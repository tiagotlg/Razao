import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { DataChangesService } from '../../core/data-changes.service';
import { Category, CategoryInput, CategoryUpdateInput } from './category.models';

const BASE_URL = '/api/categories';

/**
 * Categorias de receita e despesa, carregadas uma vez e compartilhadas
 * (página Categorias agora; filtros e janela de lançamento na 8c).
 * Mesmo padrão do AccountsService: lê e avisa o DataChangesService.
 */
@Injectable({ providedIn: 'root' })
export class CategoriesService {
  private readonly auth = inject(AuthService);
  private readonly http = inject(HttpClient);
  private readonly changes = inject(DataChangesService);

  /** Todas (receitas e despesas), já ordenadas pela API: tipo e depois nome. */
  readonly list = httpResource<Category[]>(() => {
    this.changes.version(); // algum dado mudou (ex.: o 1º lançamento trava o nome da categoria) → busca de novo
    return this.auth.isAuthenticated() ? BASE_URL : undefined;
  });

  /** Tentar de novo depois de um erro de carregamento. */
  reload(): void {
    this.list.reload();
  }

  create(input: CategoryInput): Observable<{ id: string }> {
    return this.http.post<{ id: string }>(BASE_URL, input).pipe(tap(() => this.changes.notify()));
  }

  update(id: string, input: CategoryUpdateInput): Observable<void> {
    return this.http.put<void>(`${BASE_URL}/${id}`, input).pipe(tap(() => this.changes.notify()));
  }

  /** A API recusa (409) categoria padrão e categoria usada em lançamentos. */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${BASE_URL}/${id}`).pipe(tap(() => this.changes.notify()));
  }
}
