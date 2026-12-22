import { CurrencyPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { Button } from 'primeng/button';
import { Skeleton } from 'primeng/skeleton';
import { Tooltip } from 'primeng/tooltip';

import { SelectedAccountService } from '../../core/account-selection/selected-account.service';
import { DataChangesService } from '../../core/data-changes.service';
import { isShortcutAllowed } from '../../core/keyboard/shortcuts';
import { NewTransactionService } from '../../core/layout/new-transaction.service';
import { categoryIconClass } from '../../shared/category-icons';
import { lastValue } from '../../shared/last-value';
import { addMonths, currentMonth, isSameMonth, monthLabel, monthSlideClass } from '../../shared/month';
import { AnimatedCurrency } from '../../shared/ui/animated-currency';
import { delayedTrue } from '../../shared/ui/delayed';
import { EmptyState } from '../../shared/ui/empty-state';
import { ListSkeleton } from '../../shared/ui/list-skeleton';
import { ReplayAnimation } from '../../shared/ui/replay-animation';
import { TransactionsService } from '../transactions/transactions.service';
import { dayLabel } from './day-label';
import { StatementData, StatementEntry } from './statement.models';

/**
 * Extrato: um mês por vez, agrupado por dia, com o "saldo do dia" (estilo Banco do Brasil).
 * Serve para CONFERIR o saldo; para corrigir lançamentos, use a página Lançamentos.
 * A conta vem do dropdown da topbar.
 */
@Component({
  selector: 'app-statement',
  imports: [AnimatedCurrency, Button, CurrencyPipe, EmptyState, ListSkeleton, ReplayAnimation, Skeleton, Tooltip],
  templateUrl: './statement.html',
  // ← e → trocam o mês
  host: { '(document:keydown)': 'onKeydown($event)' },
})
export class Statement {
  private readonly selectedAccount = inject(SelectedAccountService);
  private readonly transactions = inject(TransactionsService);
  protected readonly newTransaction = inject(NewTransactionService);
  private readonly changes = inject(DataChangesService);

  protected readonly dayLabel = dayLabel;
  protected readonly month = signal(currentMonth());

  protected readonly result = httpResource<StatementData>(() => {
    this.changes.version(); // lançamento, conta ou categoria mudou em qualquer lugar → busca de novo
    const { year, month } = this.month();
    const accountId = this.selectedAccount.selectedId();
    const params: Record<string, string | number> = { year, month };
    if (accountId) params['accountId'] = accountId; // sem accountId = Todas as contas
    return { url: '/api/statement', params };
  });

  /** O último extrato que chegou: fica na tela (esmaecido) enquanto o próximo carrega. */
  protected readonly statement = lastValue(this.result);

  /** Mudou o mês ou a conta do que está NA TELA → o conteúdo novo entra animado. */
  protected readonly viewKey = computed(() => {
    const data = this.statement();
    return data ? `${data.year}-${data.month}-${data.accountId ?? 'todas'}` : '';
  });
  /** Para que lado o mês novo entra: compara com o mês que estava na tela antes. */
  protected readonly slideClass = linkedSignal<StatementData | undefined, string>({
    source: this.statement,
    computation: (data, previous) =>
      data && previous?.source ? monthSlideClass(previous.source, data) : 'razao-fade-in',
  });

  // Só se demorar mais que ~150ms: resposta rápida não pisca nada
  protected readonly showSkeleton = delayedTrue(() => this.statement() === undefined);
  protected readonly isStale = delayedTrue(() => this.result.isLoading() && this.statement() !== undefined);
  protected readonly isAllAccounts = computed(() => this.selectedAccount.selectedId() === null);
  protected readonly monthTitle = computed(() => monthLabel(this.month()));
  protected readonly isCurrentMonth = computed(() => isSameMonth(this.month(), currentMonth()));

  protected previousMonth(): void {
    this.month.update((m) => addMonths(m, -1));
  }

  protected nextMonth(): void {
    this.month.update((m) => addMonths(m, 1));
  }

  protected goToCurrentMonth(): void {
    this.month.set(currentMonth());
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!isShortcutAllowed(event)) return;
    if (event.key === 'ArrowLeft') this.previousMonth();
    else if (event.key === 'ArrowRight') this.nextMonth();
  }

  protected isNew(entry: StatementEntry): boolean {
    return this.transactions.isNew(entry);
  }

  protected isTransferKind(entry: StatementEntry): boolean {
    return entry.kind === 'Transfer' || entry.kind === 'TransferIn' || entry.kind === 'TransferOut';
  }

  protected entryIconClass(entry: StatementEntry): string {
    return this.isTransferKind(entry) ? 'pi pi-arrow-right-arrow-left' : categoryIconClass(entry.categoryIcon ?? 'tag');
  }

  protected entryIconColor(entry: StatementEntry): string {
    return this.isTransferKind(entry) ? '#94a3b8' : (entry.categoryColor ?? '#94a3b8');
  }

  /** Segunda linha: a categoria, ou de/para onde foi a transferência. */
  protected entryDetail(entry: StatementEntry): string {
    const other = entry.counterpartAccountName
      ? `${entry.counterpartAccountName}${entry.counterpartDeleted ? ' (excluída)' : ''}`
      : 'outra conta';
    switch (entry.kind) {
      case 'Transfer':
        return `${entry.accountName} → ${other}`;
      case 'TransferOut':
        return `Transferência para ${other}`;
      case 'TransferIn':
        return `Transferência de ${other}`;
      default:
        return entry.categoryName ?? 'Sem categoria';
    }
  }
}
