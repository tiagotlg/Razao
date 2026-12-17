import { computed, effect, inject, Injectable, signal } from '@angular/core';

import { AccountsService } from '../../features/accounts/accounts.service';
import { AuthService } from '../auth/auth.service';

const STORAGE_KEY = 'razao.selectedAccount';

/**
 * Conta escolhida no dropdown da topbar. null = "Todas as contas".
 * O Dashboard e o Extrato (Etapa 9) leem selectedId() para montar as chamadas à API.
 */
@Injectable({ providedIn: 'root' })
export class SelectedAccountService {
  private readonly auth = inject(AuthService);
  private readonly accounts = inject(AccountsService);

  readonly selectedId = signal<string | null>(localStorage.getItem(STORAGE_KEY));

  /** A conta escolhida completa (nome, cor, saldo...), ou null para "Todas" ou enquanto carrega. */
  readonly selectedAccount = computed(() => {
    const id = this.selectedId();
    const list = this.accounts.list.hasValue() ? this.accounts.list.value() : [];
    return id ? (list.find((a) => a.id === id) ?? null) : null;
  });

  constructor() {
    // Salva a escolha para o próximo F5.
    effect(() => {
      const id = this.selectedId();
      if (id) localStorage.setItem(STORAGE_KEY, id);
      else localStorage.removeItem(STORAGE_KEY);
    });

    // Conta salva que não existe mais (excluída) -> volta para "Todas".
    effect(() => {
      if (!this.accounts.list.hasValue()) return; // ainda carregando, ou erro: não dá para saber
      const id = this.selectedId();
      if (id && !this.accounts.list.value().some((a) => a.id === id)) {
        this.selectedId.set(null);
      }
    });

    // Saiu do app -> esquece a escolha.
    effect(() => {
      if (!this.auth.isAuthenticated()) this.selectedId.set(null);
    });
  }

  select(id: string | null): void {
    this.selectedId.set(id);
  }
}
