import { CurrencyPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { Button } from 'primeng/button';

import { SelectedAccountService } from '../../core/account-selection/selected-account.service';
import { categoryIconClass } from '../../shared/category-icons';
import { addMonths, currentMonth, isSameMonth, monthLabel } from '../../shared/month';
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
  imports: [Button, CurrencyPipe],
  templateUrl: './statement.html',
})
export class Statement {
  private readonly selectedAccount = inject(SelectedAccountService);
  private readonly transactions = inject(TransactionsService);

  protected readonly dayLabel = dayLabel;
  protected readonly month = signal(currentMonth());

  protected readonly result = httpResource<StatementData>(() => {
    this.transactions.version(); // lançamento criado/editado/excluído em qualquer lugar → busca de novo
    const { year, month } = this.month();
    const accountId = this.selectedAccount.selectedId();
    const params: Record<string, string | number> = { year, month };
    if (accountId) params['accountId'] = accountId; // sem accountId = Todas as contas
    return { url: '/api/statement', params };
  });

  protected readonly statement = computed(() => (this.result.hasValue() ? this.result.value() : null));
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
