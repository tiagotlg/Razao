import { CurrencyPipe, DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { TableLazyLoadEvent, TableModule } from 'primeng/table';
import { debounceTime } from 'rxjs';

import { SelectedAccountService } from '../../core/account-selection/selected-account.service';
import { apiErrorMessage } from '../../shared/api-error';
import { categoryIconClass } from '../../shared/category-icons';
import { addMonths, currentMonth, isSameMonth, monthLabel } from '../../shared/month';
import { PagedResult } from '../../shared/paged-result';
import { CategoriesService } from '../categories/categories.service';
import {
  buildTransactionsQuery,
  TRANSACTION_TYPE_FILTER_OPTIONS,
  TransactionFilters,
  TransactionTypeFilter,
} from './transaction-filters';
import { TransactionFormDialog } from './transaction-form-dialog';
import { isTransfer, Transaction } from './transaction.models';
import { TransactionsService } from './transactions.service';

const PAGE_SIZE = 50;

/**
 * Página Lançamentos: um mês por vez, filtros (categoria, tipo, busca) e paginação no servidor.
 * A conta vem do dropdown da topbar (SelectedAccountService), como no Dashboard e no Extrato.
 */
@Component({
  selector: 'app-transactions',
  imports: [
    Button,
    CurrencyPipe,
    DatePipe,
    FormsModule,
    IconField,
    InputIcon,
    InputText,
    Select,
    TableModule,
    TransactionFormDialog,
  ],
  templateUrl: './transactions.html',
})
export class Transactions {
  private readonly selectedAccount = inject(SelectedAccountService);
  private readonly categories = inject(CategoriesService);
  private readonly transactions = inject(TransactionsService);
  private readonly messages = inject(MessageService);
  private readonly confirmation = inject(ConfirmationService);

  protected readonly pageSize = PAGE_SIZE;
  protected readonly iconClass = categoryIconClass;
  protected readonly isTransfer = isTransfer;
  protected readonly typeOptions = TRANSACTION_TYPE_FILTER_OPTIONS;

  // ── Filtros ──────────────────────────────────────────────
  protected readonly month = signal(currentMonth());
  protected readonly categoryId = signal<string | null>(null);
  protected readonly type = signal<TransactionTypeFilter | null>(null);
  /** O que está no campo de busca agora (muda a cada tecla). */
  protected readonly searchText = signal('');
  /** A busca que vai para a API: só depois de 300 ms sem digitar, para não fazer uma requisição por tecla. */
  private readonly search = toSignal(toObservable(this.searchText).pipe(debounceTime(300)), { initialValue: '' });

  private readonly filters = computed<TransactionFilters>(() => ({
    accountId: this.selectedAccount.selectedId(),
    month: this.month(),
    categoryId: this.categoryId(),
    type: this.type(),
    search: this.search(),
  }));

  /** Página atual (começa em 1). Volta sozinha para 1 sempre que algum filtro muda. */
  protected readonly page = linkedSignal({ source: this.filters, computation: () => 1 });

  protected readonly result = httpResource<PagedResult<Transaction>>(() => {
    this.transactions.version(); // depois de criar, editar ou excluir (de qualquer lugar), busca de novo
    return { url: '/api/transactions', params: buildTransactionsQuery(this.filters(), this.page(), PAGE_SIZE) };
  });

  protected readonly rows = computed(() => (this.result.hasValue() ? this.result.value().items : []));
  protected readonly total = computed(() => (this.result.hasValue() ? this.result.value().totalCount : 0));
  protected readonly first = computed(() => (this.page() - 1) * PAGE_SIZE);

  protected readonly monthTitle = computed(() => monthLabel(this.month()));
  protected readonly isCurrentMonth = computed(() => isSameMonth(this.month(), currentMonth()));
  protected readonly hasExtraFilters = computed(
    () => this.categoryId() !== null || this.type() !== null || this.searchText().trim() !== '',
  );

  /** Categorias agrupadas para o filtro: Despesas primeiro (o mais usado), depois Receitas. */
  protected readonly categoryGroups = computed(() => {
    const all = this.categories.list.hasValue() ? this.categories.list.value() : [];
    return [
      { label: 'Despesas', items: all.filter((c) => c.kind === 'Expense') },
      { label: 'Receitas', items: all.filter((c) => c.kind === 'Income') },
    ];
  });

  // Janela de edição (criar é pelo + da topbar)
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<Transaction | null>(null);

  protected openEdit(transaction: Transaction): void {
    this.editing.set(transaction);
    this.formOpen.set(true);
  }

  protected previousMonth(): void {
    this.month.update((m) => addMonths(m, -1));
  }

  protected nextMonth(): void {
    this.month.update((m) => addMonths(m, 1));
  }

  protected goToCurrentMonth(): void {
    this.month.set(currentMonth());
  }

  protected clearFilters(): void {
    this.categoryId.set(null);
    this.type.set(null);
    this.searchText.set('');
  }

  /** O p-table avisa quando a pessoa troca de página (e uma vez ao aparecer). */
  protected onLazyLoad(event: TableLazyLoadEvent): void {
    const rows = event.rows ?? PAGE_SIZE;
    this.page.set(Math.floor((event.first ?? 0) / rows) + 1);
  }

  protected confirmDelete(transaction: Transaction): void {
    const transfer = isTransfer(transaction);
    this.confirmation.confirm({
      header: transfer ? 'Excluir transferência' : 'Excluir lançamento',
      message: transfer
        ? 'Uma transferência tem duas partes (a saída de uma conta e a entrada na outra). As duas serão excluídas.'
        : `Excluir "${transaction.description}"? Essa ação não pode ser desfeita.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Excluir',
      rejectLabel: 'Cancelar',
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', text: true },
      accept: () =>
        this.transactions.delete(transaction.id).subscribe({
          next: () =>
            this.messages.add({
              severity: 'success',
              summary: transfer ? 'Transferência excluída' : 'Lançamento excluído',
              detail: transaction.description,
            }),
          error: (error) =>
            this.messages.add({
              severity: 'error',
              summary: 'Não foi possível excluir',
              detail: apiErrorMessage(error),
              life: 6000,
            }),
        }),
    });
  }
}
