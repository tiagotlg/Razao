import { httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { AuthService } from '../../core/auth/auth.service';
import { Account } from './account.models';

/** Contas do usuário, carregadas uma vez e compartilhadas por quem precisar (seletor da topbar, página Contas...). */
@Injectable({ providedIn: 'root' })
export class AccountsService {
  private readonly auth = inject(AuthService);

  /**
   * Ativas e arquivadas (o seletor mostra as arquivadas no fim).
   * A URL depende de isAuthenticated(): deslogado = undefined = nenhuma requisição;
   * ao logar, o httpResource percebe a mudança e busca sozinho.
   */
  readonly list = httpResource<Account[]>(() =>
    this.auth.isAuthenticated() ? '/api/accounts?includeArchived=true' : undefined,
  );

  /** Para depois de criar/editar/arquivar uma conta (Etapa 8). */
  reload(): void {
    this.list.reload();
  }
}
