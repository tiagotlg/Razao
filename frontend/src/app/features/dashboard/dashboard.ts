import { CurrencyPipe, DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { Skeleton } from 'primeng/skeleton';

import { SelectedAccountService } from '../../core/account-selection/selected-account.service';
import { DataChangesService } from '../../core/data-changes.service';
import { NewTransactionService } from '../../core/layout/new-transaction.service';
import { categoryIconClass } from '../../shared/category-icons';
import { lastValue } from '../../shared/last-value';
import { currentMonth, monthLabel } from '../../shared/month';
import { PagedResult } from '../../shared/paged-result';
import { AnimatedCurrency } from '../../shared/ui/animated-currency';
import { delayedTrue } from '../../shared/ui/delayed';
import { EmptyState } from '../../shared/ui/empty-state';
import { ListSkeleton } from '../../shared/ui/list-skeleton';
import { Transaction } from '../transactions/transaction.models';
import { TransactionsService } from '../transactions/transactions.service';
import { CategorySpendingCard } from './category-spending-card';
import { DashboardData } from './dashboard.models';
import { MonthlyEvolutionCard } from './monthly-evolution-card';
import { buildSummaryCards, CardTone, SummaryCardKey } from './summary-cards';

const RECENT_COUNT = 5;
/** Mesma cor que a API usa para "Sem categoria" na rosca. */
const UNCATEGORIZED_COLOR = '#9ca3af';

const CARD_ICONS: Record<SummaryCardKey, string> = {
  balance: 'pi pi-wallet',
  income: 'pi pi-arrow-down-left',
  expense: 'pi pi-arrow-up-right',
  result: 'pi pi-chart-line',
};

const TONE_CLASSES: Record<CardTone, string> = {
  positive: 'text-green-500',
  negative: 'text-red-500',
  neutral: '',
};

/**
 * Página inicial: sempre o MÊS ATUAL da conta escolhida na topbar.
 * Para ver meses anteriores, os widgets levam ao Extrato.
 */
@Component({
  selector: 'app-dashboard',
  imports: [
    AnimatedCurrency,
    Button,
    CategorySpendingCard,
    CurrencyPipe,
    DatePipe,
    EmptyState,
    ListSkeleton,
    MonthlyEvolutionCard,
    RouterLink,
    Skeleton,
  ],
  templateUrl: './dashboard.html',
})
export class Dashboard {
  private readonly selectedAccount = inject(SelectedAccountService);
  private readonly transactions = inject(TransactionsService);
  protected readonly newTransaction = inject(NewTransactionService);
  private readonly changes = inject(DataChangesService);

  protected readonly cardIcons = CARD_ICONS;
  protected readonly toneClasses = TONE_CLASSES;
  protected readonly monthTitle = monthLabel(currentMonth());

  /** Sem year/month: a API usa o mês atual. */
  protected readonly dashboard = httpResource<DashboardData>(() => {
    this.changes.version(); // lançamento, conta ou categoria mudou → busca de novo
    const accountId = this.selectedAccount.selectedId();
    const params: Record<string, string> = {};
    if (accountId) params['accountId'] = accountId; // sem accountId = Todas as contas
    return { url: '/api/dashboard', params };
  });

  /** Só receitas e despesas: transferências entre contas ficam no Extrato (regra 1). */
  protected readonly recent = httpResource<PagedResult<Transaction>>(() => {
    this.changes.version();
    const accountId = this.selectedAccount.selectedId();
    const params: Record<string, string | number | readonly string[]> = {
      page: 1,
      pageSize: RECENT_COUNT,
      types: ['Income', 'Expense'],
    };
    if (accountId) params['accountId'] = accountId;
    return { url: '/api/transactions', params };
  });

  /** O último resumo que chegou: fica na tela enquanto o próximo carrega (sem piscar). */
  private readonly data = lastValue(this.dashboard);
  private readonly lastRecent = lastValue(this.recent);

  protected readonly cards = computed(() => {
    const data = this.data();
    return data ? buildSummaryCards(data.banking.summary) : [];
  });

  /** null só antes da primeira resposta (o widget mostra o skeleton). */
  protected readonly spending = computed(() => this.data()?.banking.spendingByCategory ?? null);
  protected readonly evolution = computed(() => this.data()?.banking.monthlyEvolution ?? null);

  /** undefined = ainda não chegou nada (mostra o skeleton). */
  protected readonly recentItems = computed(() => this.lastRecent()?.items);

  // Skeleton e "esmaecido" só se demorar mais que ~150ms: resposta rápida não pisca nada
  protected readonly showCardsSkeleton = delayedTrue(() => this.data() === undefined);
  protected readonly showRecentSkeleton = delayedTrue(() => this.lastRecent() === undefined);
  protected readonly isStale = delayedTrue(() => this.dashboard.isLoading() && this.data() !== undefined);
  protected readonly isRecentStale = delayedTrue(() => this.recent.isLoading() && this.lastRecent() !== undefined);
  protected readonly isAllAccounts = computed(() => this.selectedAccount.selectedId() === null);

  protected isNew(transaction: Transaction): boolean {
    return this.transactions.isNew(transaction);
  }

  /** Sem categoria: o mesmo "?" cinza da rosca. */
  protected iconClass(transaction: Transaction): string {
    return categoryIconClass(transaction.categoryIcon ?? 'question-circle');
  }

  protected iconColor(transaction: Transaction): string {
    return transaction.categoryColor ?? UNCATEGORIZED_COLOR;
  }
}
