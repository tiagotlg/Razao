import { CurrencyPipe, DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, linkedSignal, signal, untracked } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Button } from 'primeng/button';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { TableLazyLoadEvent, TableModule } from 'primeng/table';
import { Tooltip } from 'primeng/tooltip';
import { debounceTime } from 'rxjs';

import { SelectedAccountService } from '../../core/account-selection/selected-account.service';
import { DataChangesService } from '../../core/data-changes.service';
import { isShortcutAllowed } from '../../core/keyboard/shortcuts';
import { NewTransactionService } from '../../core/layout/new-transaction.service';
import { categoryIconClass } from '../../shared/category-icons';
import { lastValue } from '../../shared/last-value';
import { addMonths, currentMonth, isSameMonth, monthLabel, monthSlideClass, YearMonth } from '../../shared/month';
import { PagedResult } from '../../shared/paged-result';
import { delayedTrue } from '../../shared/ui/delayed';
import { EmptyState } from '../../shared/ui/empty-state';
import { ListSkeleton } from '../../shared/ui/list-skeleton';
import { prefersReducedMotion } from '../../shared/ui/motion';
import { ReplayAnimation } from '../../shared/ui/replay-animation';
import { CategoriesService } from '../categories/categories.service';
import {
  buildTransactionsQuery,
  TRANSACTION_TYPE_FILTER_OPTIONS,
  TransactionFilters,
  TransactionTypeFilter,
} from './transaction-filters';
import { TransactionFormDialog } from './transaction-form-dialog';
import { PendingDeletesService } from './pending-deletes.service';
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
    EmptyState,
    FormsModule,
    IconField,
    InputIcon,
    InputText,
    ListSkeleton,
    ReplayAnimation,
    Select,
    TableModule,
    Tooltip,
    TransactionFormDialog,
  ],
  templateUrl: './transactions.html',
  // ← e → trocam o mês
  host: { '(document:keydown)': 'onKeydown($event)' },
})
export class Transactions {
  private readonly selectedAccount = inject(SelectedAccountService);
  private readonly categories = inject(CategoriesService);
  private readonly transactions = inject(TransactionsService);
  private readonly pendingDeletes = inject(PendingDeletesService);
  protected readonly newTransaction = inject(NewTransactionService);
  private readonly changes = inject(DataChangesService);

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
    this.changes.version(); // lançamento, conta ou categoria mudou (em qualquer lugar) → busca de novo
    return { url: '/api/transactions', params: buildTransactionsQuery(this.filters(), this.page(), PAGE_SIZE) };
  });

  /** A última página que chegou: fica na tela (esmaecida) enquanto a próxima carrega. */
  private readonly data = lastValue(this.result);
  protected readonly hasData = computed(() => this.data() !== undefined);

  /** Sem os que estão esperando o "Desfazer" (ou acabaram de ser excluídos). */
  protected readonly rows = computed(() =>
    (this.data()?.items ?? []).filter((t) => !this.pendingDeletes.isHidden(t)),
  );
  /** O total do servidor, menos os escondidos desta página (até a lista buscar de novo). */
  protected readonly total = computed(() => {
    const data = this.data();
    return data ? data.totalCount - (data.items.length - this.rows().length) : 0;
  });

  /**
   * O que está na tela: mês e conta, e a animação de entrada. Calculado quando os DADOS chegam
   * (e não no clique), para o mês novo entrar deslizando só quando estiver pronto.
   */
  protected readonly view = linkedSignal<PagedResult<Transaction> | undefined, { month: YearMonth; key: string; animation: string }>({
    source: this.data,
    computation: (_data, previous) => {
      const month = untracked(this.month);
      const account = untracked(this.selectedAccount.selectedId) ?? 'todas';
      return {
        month,
        key: `${month.year}-${month.month}-${account}`,
        animation: previous ? monthSlideClass(previous.value.month, month) : 'razao-fade-in',
      };
    },
  });

  // Só se demorar mais que ~150ms: resposta rápida não pisca nada
  protected readonly showSkeleton = delayedTrue(() => this.data() === undefined);
  protected readonly isStale = delayedTrue(() => this.result.isLoading() && this.data() !== undefined);

  /** A linha é a mesma enquanto o id for o mesmo (mesmo depois de buscar de novo): não recria à toa. */
  protected readonly trackById = (_index: number, transaction: Transaction) => transaction.id;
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

  /**
   * Sem "Tem certeza?": a linha sai deslizando e aparece "Lançamento excluído · Desfazer".
   * A exclusão de verdade só vai para a API quando o toast fecha (PendingDeletesService).
   * Numa transferência, as duas pernas somem juntas (a API exclui as duas).
   *
   * A animação roda ANTES de esconder: a linha é desenhada pelo p-table, e o animate.leave do
   * Angular não alcança linhas de um template renderizado por outro componente.
   */
  protected delete(transaction: Transaction, event: Event): void {
    const row = (event.target as HTMLElement | null)?.closest('tr');
    if (!row || prefersReducedMotion()) {
      this.pendingDeletes.schedule(transaction);
      return;
    }
    if (row.classList.contains('razao-row-leave')) return; // clique duplo: já está saindo
    row.classList.add('razao-row-leave');
    const onEnd = (e: AnimationEvent) => {
      if (e.animationName !== 'razao-row-leave') return; // outra animação (ex.: o destaque de linha nova)
      row.removeEventListener('animationend', onEnd);
      this.pendingDeletes.schedule(transaction);
    };
    row.addEventListener('animationend', onEnd);
  }

  protected isNew(transaction: Transaction): boolean {
    return this.transactions.isNew(transaction);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!isShortcutAllowed(event)) return;
    if (event.key === 'ArrowLeft') this.previousMonth();
    else if (event.key === 'ArrowRight') this.nextMonth();
  }
}
