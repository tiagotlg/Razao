import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { DataChangesService } from '../../core/data-changes.service';
import { Account, AccountInput } from './account.models';

const BASE_URL = '/api/accounts';

/**
 * Contas do usuário, carregadas uma vez e compartilhadas por quem precisar (seletor da topbar, página Contas...).
 * Toda alteração recarrega a lista: assim a página e o dropdown da topbar se atualizam juntos.
 */
@Injectable({ providedIn: 'root' })
export class AccountsService {
  private readonly auth = inject(AuthService);
  private readonly http = inject(HttpClient);
  private readonly changes = inject(DataChangesService);

  /**
   * Ativas e arquivadas (o seletor mostra as arquivadas no fim).
   * A URL depende de isAuthenticated(): deslogado = undefined = nenhuma requisição;
   * ao logar, o httpResource percebe a mudança e busca sozinho.
   */
  readonly list = httpResource<Account[]>(() => {
    this.changes.version(); // algum dado mudou (aqui ou em lançamentos) → busca de novo, por causa do saldo
    return this.auth.isAuthenticated() ? `${BASE_URL}?includeArchived=true` : undefined;
  });

  /** Tentar de novo depois de um erro de carregamento. */
  reload(): void {
    this.list.reload();
  }

  /** A API responde 201 com { id } da conta criada. */
  create(input: AccountInput): Observable<{ id: string }> {
    return this.http.post<{ id: string }>(BASE_URL, input).pipe(tap(() => this.changes.notify()));
  }

  update(id: string, input: AccountInput): Observable<void> {
    return this.http.put<void>(`${BASE_URL}/${id}`, input).pipe(tap(() => this.changes.notify()));
  }

  archive(id: string): Observable<void> {
    return this.http.post<void>(`${BASE_URL}/${id}/archive`, null).pipe(tap(() => this.changes.notify()));
  }

  unarchive(id: string): Observable<void> {
    return this.http.post<void>(`${BASE_URL}/${id}/unarchive`, null).pipe(tap(() => this.changes.notify()));
  }

  /** Quem decide se pode excluir é a API (409 com a explicação quando não pode). */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${BASE_URL}/${id}`).pipe(tap(() => this.changes.notify()));
  }
}
