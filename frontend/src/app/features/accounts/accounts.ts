import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { ConfirmationService, MenuItem, MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { Menu } from 'primeng/menu';
import { TableModule } from 'primeng/table';
import { Observable } from 'rxjs';

import { accountTypeLabel } from '../../shared/account-type';
import { apiErrorMessage } from '../../shared/api-error';
import { lastValue } from '../../shared/last-value';
import { AnimatedCurrency } from '../../shared/ui/animated-currency';
import { delayedTrue } from '../../shared/ui/delayed';
import { EmptyState } from '../../shared/ui/empty-state';
import { ListSkeleton } from '../../shared/ui/list-skeleton';
import { AccountFormDialog } from './account-form-dialog';
import { Account } from './account.models';
import { AccountsService } from './accounts.service';

/** Página Contas: lista com saldo atual, criar/editar, arquivar/desarquivar e excluir. */
@Component({
  selector: 'app-accounts',
  imports: [AccountFormDialog, AnimatedCurrency, Button, CurrencyPipe, EmptyState, ListSkeleton, Menu, TableModule],
  templateUrl: './accounts.html',
})
export class Accounts {
  protected readonly accounts = inject(AccountsService);
  private readonly messages = inject(MessageService);
  private readonly confirmation = inject(ConfirmationService);

  private readonly actionsMenu = viewChild.required<Menu>('actionsMenu');

  /** A mesma lista do dropdown da topbar (a última que chegou: não some enquanto recarrega). */
  private readonly list = lastValue(this.accounts.list);
  protected readonly loaded = computed(() => this.list() !== undefined);
  /** Só se demorar mais que ~150ms: resposta rápida não pisca nada. */
  protected readonly showSkeleton = delayedTrue(() => this.list() === undefined);

  /** Separada em ativas e arquivadas. */
  private readonly all = computed(() => this.list() ?? []);
  protected readonly active = computed(() => this.all().filter((a) => !a.isArchived));
  protected readonly archived = computed(() => this.all().filter((a) => a.isArchived));
  protected readonly showArchived = signal(false);

  protected readonly typeLabel = accountTypeLabel;
  /** A linha é a mesma enquanto o id for o mesmo: o saldo "conta" até o valor novo em vez de recriar a linha. */
  protected readonly trackById = (_index: number, account: Account) => account.id;

  // Janela de criar/editar
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<Account | null>(null);

  /** Itens do menu ⋮, montados para a conta em que a pessoa clicou. */
  protected readonly menuItems = signal<MenuItem[]>([]);

  protected openCreate(): void {
    this.editing.set(null);
    this.formOpen.set(true);
  }

  protected openEdit(account: Account): void {
    this.editing.set(account);
    this.formOpen.set(true);
  }

  protected openMenu(event: Event, account: Account): void {
    this.menuItems.set([
      account.isArchived
        ? { label: 'Desarquivar', icon: 'pi pi-inbox', command: () => this.unarchive(account) }
        : { label: 'Arquivar', icon: 'pi pi-box', command: () => this.archive(account) },
      { separator: true },
      { label: 'Excluir', icon: 'pi pi-trash', command: () => this.confirmDelete(account) },
    ]);
    this.actionsMenu().toggle(event);
  }

  private archive(account: Account): void {
    this.run(this.accounts.archive(account.id), 'Conta arquivada', account.name);
  }

  private unarchive(account: Account): void {
    this.run(this.accounts.unarchive(account.id), 'Conta desarquivada', account.name);
  }

  private confirmDelete(account: Account): void {
    this.confirmation.confirm({
      header: 'Excluir conta',
      message: `Excluir a conta "${account.name}"? Essa ação não pode ser desfeita.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Excluir',
      rejectLabel: 'Cancelar',
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', text: true },
      accept: () => this.run(this.accounts.delete(account.id), 'Conta excluída', account.name),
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
