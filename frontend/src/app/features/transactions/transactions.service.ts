import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { AccountsService } from '../accounts/accounts.service';
import { CategoriesService } from '../categories/categories.service';
import { TransactionInput, TransactionUpdateInput, TransferInput } from './transaction.models';

const BASE_URL = '/api/transactions';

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

  /** A API responde 201 com { id }. */
  create(input: TransactionInput): Observable<{ id: string }> {
    return this.http.post<{ id: string }>(BASE_URL, input).pipe(tap(() => this.changed()));
  }

  /** Cria as duas pernas de uma vez; a API devolve o id que liga as duas. */
  createTransfer(input: TransferInput): Observable<{ transferGroupId: string }> {
    return this.http
      .post<{ transferGroupId: string }>(`${BASE_URL}/transfers`, input)
      .pipe(tap(() => this.changed()));
  }

  /** Transferências não podem ser editadas (a API responde 409). */
  update(id: string, input: TransactionUpdateInput): Observable<void> {
    return this.http.put<void>(`${BASE_URL}/${id}`, input).pipe(tap(() => this.changed()));
  }

  /** Numa transferência, a API exclui as duas pernas. */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${BASE_URL}/${id}`).pipe(tap(() => this.changed()));
  }

  private changed(): void {
    this.version.update((v) => v + 1);
    // Lançamentos mexem no saldo das contas e no "em uso" das categorias
    this.accounts.reload();
    this.categories.reload();
  }
}
