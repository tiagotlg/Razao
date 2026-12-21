import { CurrencyPipe, DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from 'primeng/button';

import { SelectedAccountService } from '../../core/account-selection/selected-account.service';
import { categoryIconClass } from '../../shared/category-icons';
import { currentMonth, monthLabel } from '../../shared/month';
import { PagedResult } from '../../shared/paged-result';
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
  imports: [Button, CategorySpendingCard, CurrencyPipe, DatePipe, MonthlyEvolutionCard, RouterLink],
  templateUrl: './dashboard.html',
})
export class Dashboard {
  private readonly selectedAccount = inject(SelectedAccountService);
  private readonly transactions = inject(TransactionsService);

  protected readonly cardIcons = CARD_ICONS;
  protected readonly toneClasses = TONE_CLASSES;
  protected readonly monthTitle = monthLabel(currentMonth());

  /** Sem year/month: a API usa o mês atual. */
  protected readonly dashboard = httpResource<DashboardData>(() => {
    this.transactions.version(); // lançamento criado/editado/excluído → busca de novo
    const accountId = this.selectedAccount.selectedId();
    const params: Record<string, string> = {};
    if (accountId) params['accountId'] = accountId; // sem accountId = Todas as contas
    return { url: '/api/dashboard', params };
  });

  /** Só receitas e despesas: transferências entre contas ficam no Extrato (regra 1). */
  protected readonly recent = httpResource<PagedResult<Transaction>>(() => {
    this.transactions.version();
    const accountId = this.selectedAccount.selectedId();
    const params: Record<string, string | number | readonly string[]> = {
      page: 1,
      pageSize: RECENT_COUNT,
      types: ['Income', 'Expense'],
    };
    if (accountId) params['accountId'] = accountId;
    return { url: '/api/transactions', params };
  });

  protected readonly cards = computed(() =>
    this.dashboard.hasValue() ? buildSummaryCards(this.dashboard.value().banking.summary) : [],
  );

  /** null enquanto carrega (o widget mostra o "carregando"). */
  protected readonly spending = computed(() =>
    this.dashboard.hasValue() ? this.dashboard.value().banking.spendingByCategory : null,
  );

  protected readonly evolution = computed(() =>
    this.dashboard.hasValue() ? this.dashboard.value().banking.monthlyEvolution : null,
  );

  protected readonly recentItems = computed(() => (this.recent.hasValue() ? this.recent.value().items : []));
  protected readonly isAllAccounts = computed(() => this.selectedAccount.selectedId() === null);

  /** Sem categoria: o mesmo "?" cinza da rosca. */
  protected iconClass(transaction: Transaction): string {
    return categoryIconClass(transaction.categoryIcon ?? 'question-circle');
  }

  protected iconColor(transaction: Transaction): string {
    return transaction.categoryColor ?? UNCATEGORIZED_COLOR;
  }
}
