import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { AccountsService } from '../accounts/accounts.service';
import { CategoriesService } from '../categories/categories.service';
import { Transaction, TransactionInput, TransactionUpdateInput, TransferInput } from './transaction.models';

const BASE_URL = '/api/transactions';
/** Por quanto tempo o lançamento recém-criado é "novo" (entra com destaque nas listas). */
const NEW_HIGHLIGHT_MS = 2000;

/**
 * Ações sobre lançamentos. A lista em si fica na página (depende dos filtros dela),
 * e "version" avisa quem estiver mostrando lançamentos que algo mudou.
 */
@Injectable({ providedIn: 'root' })
export class TransactionsService {
  private readonly http = inject(HttpClient);
  private readonly accounts = inject(AccountsService);
  private readonly categories = inject(CategoriesService);

  /**
   * Muda a cada criação/edição/exclusão. Quem lê version() dentro de um httpResource
   * busca de novo sozinho (Lançamentos agora; Extrato e Dashboard depois).
   */
  readonly version = signal(0);

  /** Id do último lançamento criado (ou o grupo, se foi transferência). Volta a null depois de 2s. */
  private readonly lastCreatedKey = signal<string | null>(null);
  private lastCreatedTimer: ReturnType<typeof setTimeout> | undefined;

  /** Acabou de ser criado? As listas (Lançamentos, Extrato, Dashboard) usam para a linha entrar com destaque. */
  isNew(item: Pick<Transaction, 'id' | 'transferGroupId'>): boolean {
    const key = this.lastCreatedKey();
    return key !== null && (key === item.id || key === item.transferGroupId);
  }

  /** A API responde 201 com { id }. */
  create(input: TransactionInput): Observable<{ id: string }> {
    return this.http.post<{ id: string }>(BASE_URL, input).pipe(
      tap(({ id }) => {
        this.markCreated(id);
        this.changed();
      }),
    );
  }

  /** Cria as duas pernas de uma vez; a API devolve o id que liga as duas. */
  createTransfer(input: TransferInput): Observable<{ transferGroupId: string }> {
    return this.http
      .post<{ transferGroupId: string }>(`${BASE_URL}/transfers`, input)
      .pipe(
        tap(({ transferGroupId }) => {
          this.markCreated(transferGroupId);
          this.changed();
        }),
      );
  }

  /** Transferências não podem ser editadas (a API responde 409). */
  update(id: string, input: TransactionUpdateInput): Observable<void> {
    return this.http.put<void>(`${BASE_URL}/${id}`, input).pipe(tap(() => this.changed()));
  }

  /** Numa transferência, a API exclui as duas pernas. */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${BASE_URL}/${id}`).pipe(tap(() => this.changed()));
  }

  private markCreated(key: string): void {
    clearTimeout(this.lastCreatedTimer);
    this.lastCreatedKey.set(key);
    this.lastCreatedTimer = setTimeout(() => this.lastCreatedKey.set(null), NEW_HIGHLIGHT_MS);
  }

  private changed(): void {
    this.version.update((v) => v + 1);
    // Lançamentos mexem no saldo das contas e no "em uso" das categorias
    this.accounts.reload();
    this.categories.reload();
  }
}
