import { Component, computed, inject, signal } from '@angular/core';
import { CategoriesService } from './categories.service';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Category, CategoryKind } from './category.models';
import { Observable } from 'rxjs';
import { apiErrorMessage } from '../../shared/api-error';
import { CategoryFormDialog } from './category-form-dialog';
import { Button } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { categoryIconClass } from '../../shared/category-icons';
import { lastValue } from '../../shared/last-value';
import { delayedTrue } from '../../shared/ui/delayed';
import { EmptyState } from '../../shared/ui/empty-state';
import { ListSkeleton } from '../../shared/ui/list-skeleton';

/**
 * Página Categorias: duas listas (Receitas e Despesas), criar/editar e excluir.
 * Modelo: features/accounts/accounts.ts + accounts.html.
 */
@Component({
  selector: 'app-categories',
  imports: [CategoryFormDialog, Button, EmptyState, ListSkeleton, TableModule],
  templateUrl: './categories.html',
})
export class Categories {
  protected readonly categories = inject(CategoriesService);
  private readonly messages = inject(MessageService);
  private readonly confirmation = inject(ConfirmationService);

  protected readonly iconClass = categoryIconClass;

  /** A última lista que chegou: não some enquanto recarrega. */
  private readonly list = lastValue(this.categories.list);
  protected readonly loaded = computed(() => this.list() !== undefined);
  /** Só se demorar mais que ~150ms: resposta rápida não pisca nada. */
  protected readonly showSkeleton = delayedTrue(() => this.list() === undefined);
  protected readonly trackById = (_index: number, category: Category) => category.id;

  /** Todas as categorias, separadas em Receitas e Despesas. */
  private readonly all = computed(() => this.list() ?? []);
  protected readonly incomes = computed(() => this.all().filter((a) => a.kind === 'Income'));
  protected readonly expenses = computed(() => this.all().filter((a) => a.kind === 'Expense'));

  // Janela de criar/editar
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<Category | null>(null);
  protected readonly newKind = signal<CategoryKind>('Expense');

  protected readonly sections = computed(() => [
    { kind: 'Income' as CategoryKind, title: 'Receitas', items: this.incomes() },
    { kind: 'Expense' as CategoryKind, title: 'Despesas', items: this.expenses() },
  ]);

  protected openCreate(kind: CategoryKind): void {
    this.editing.set(null);
    this.formOpen.set(true);
    this.newKind.set(kind);
  }

  protected openEdit(category: Category): void {
    this.editing.set(category);
    this.formOpen.set(true);
    this.newKind.set(category.kind);
  }

  protected confirmDelete(category: Category): void {
    // Em uso: nem pergunta, a API recusaria. Explica o que fazer.
    if (category.isInUse) {
      this.messages.add({
        severity: 'warn',
        summary: 'Categoria em uso',
        detail: `"${category.name}" tem lançamentos. Mova-os para outra categoria antes de excluir.`,
        life: 6000,
      });
      return;
    }

    this.confirmation.confirm({
      header: 'Excluir categoria',
      message: `Excluir a categoria "${category.name}"? Essa ação não pode ser desfeita.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Excluir',
      rejectLabel: 'Cancelar',
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', text: true },
      accept: () => this.run(this.categories.delete(category.id), 'Categoria excluída', category.name),
    });
  }

  /** Executa uma ação e mostra o resultado num toast (sucesso, ou a mensagem de erro da API). */
  private run(request: Observable<void>, successSummary: string, detail: string): void {
    request.subscribe({
      next: () => this.messages.add({ severity: 'success', summary: successSummary, detail }),
      error: (error) =>
        this.messages.add({
          severity: 'error',
          summary: 'Não foi possível concluir',
          detail: apiErrorMessage(error),
          life: 6000,
        }),
    });
  }
}
