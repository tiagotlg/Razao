import { computed, inject, Injectable, signal } from '@angular/core';
import { MessageService } from 'primeng/api';

import { apiErrorMessage } from '../../shared/api-error';
import { isTransfer, Transaction } from './transaction.models';
import { TransactionsService } from './transactions.service';

/** O <p-toast key="undo"> do shell é o que mostra o botão "Desfazer". */
export const UNDO_TOAST_KEY = 'undo';
/** Quanto tempo dá para desfazer (a contagem pausa enquanto o mouse está em cima do toast). */
export const UNDO_WINDOW_MS = 6000;
/** Rede de segurança: se o toast nunca fechar (ex.: a página do shell sumiu), exclui mesmo assim. */
const SAFETY_MS = 60_000;

/** Dados que vão junto na mensagem do toast. */
export interface UndoToastData {
  pendingId: string;
}

/**
 * Exclusão com "Desfazer": a linha some na hora, mas o DELETE só vai para a API quando o toast fecha.
 * - Desfazer → cancela (nada foi enviado).
 * - Toast fechou (tempo acabou ou X) → exclui de verdade.
 * - Fechou a aba antes → a exclusão não acontece (o lado seguro do erro).
 * Fica no root (e não na página): trocar de página no meio não perde nada.
 */
@Injectable({ providedIn: 'root' })
export class PendingDeletesService {
  private readonly transactions = inject(TransactionsService);
  private readonly messages = inject(MessageService);

  /** Esperando o toast fechar. */
  private readonly pending = signal<ReadonlyMap<string, Transaction>>(new Map());
  /** Já excluídos: continuam escondidos até a lista buscar de novo (evita a linha "voltar" por um instante). */
  private readonly gone = signal<ReadonlySet<string>>(new Set());
  private readonly safetyTimers = new Map<string, ReturnType<typeof setTimeout>>();

  /** Ids e grupos de transferência que a lista não deve mostrar. */
  private readonly hiddenKeys = computed(() => {
    const keys = new Set(this.gone());
    for (const transaction of this.pending().values()) for (const key of keysOf(transaction)) keys.add(key);
    return keys;
  });

  /** Numa transferência, esconder uma perna esconde as duas (a API exclui as duas). */
  isHidden(transaction: Transaction): boolean {
    const keys = this.hiddenKeys();
    return keys.has(transaction.id) || (transaction.transferGroupId !== null && keys.has(transaction.transferGroupId));
  }

  schedule(transaction: Transaction): void {
    this.pending.update((map) => new Map(map).set(transaction.id, transaction));
    this.safetyTimers.set(transaction.id, setTimeout(() => this.commit(transaction.id), SAFETY_MS));

    const data: UndoToastData = { pendingId: transaction.id };
    this.messages.add({
      key: UNDO_TOAST_KEY,
      severity: 'contrast',
      summary: isTransfer(transaction) ? 'Transferência excluída' : 'Lançamento excluído',
      detail: transaction.description,
      // Sem o timer do PrimeNG: quem fecha o toast é a contagem regressiva (app-undo-countdown),
      // que mostra os segundos que faltam
      sticky: true,
      data,
    });
  }

  /** Desfazer: a linha volta e nada é enviado para a API. */
  undo(id: string): void {
    if (!this.pending().has(id)) return;
    this.clearSafetyTimer(id);
    this.pending.update((map) => withoutKey(map, id));
  }

  /** Exclui de verdade. Chamar de novo (ou depois do Desfazer) não faz nada. */
  commit(id: string): void {
    const transaction = this.pending().get(id);
    if (!transaction) return;

    this.clearSafetyTimer(id);
    const keys = keysOf(transaction);
    this.gone.update((set) => new Set([...set, ...keys]));
    this.pending.update((map) => withoutKey(map, id));

    this.transactions.delete(id).subscribe({
      error: (error) => {
        // Não excluiu: a linha volta e a pessoa fica sabendo
        this.gone.update((set) => new Set([...set].filter((key) => !keys.includes(key))));
        this.messages.add({
          severity: 'error',
          summary: 'Não foi possível excluir',
          detail: apiErrorMessage(error),
          life: 6000,
        });
      },
    });
  }

  /** Exclui agora tudo o que está esperando (ex.: antes de sair do app). */
  flush(): void {
    for (const id of [...this.pending().keys()]) this.commit(id);
  }

  private clearSafetyTimer(id: string): void {
    clearTimeout(this.safetyTimers.get(id));
    this.safetyTimers.delete(id);
  }
}

function keysOf(transaction: Transaction): string[] {
  return transaction.transferGroupId ? [transaction.id, transaction.transferGroupId] : [transaction.id];
}

function withoutKey<K, V>(map: ReadonlyMap<K, V>, key: K): Map<K, V> {
  const copy = new Map(map);
  copy.delete(key);
  return copy;
}
