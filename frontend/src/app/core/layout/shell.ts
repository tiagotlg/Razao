import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Button } from 'primeng/button';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { Drawer } from 'primeng/drawer';
import { Toast } from 'primeng/toast';
import { Tooltip } from 'primeng/tooltip';
import { ToastMessageOptions } from 'primeng/api';
import { filter, map } from 'rxjs';

import {
  PendingDeletesService,
  UNDO_TOAST_KEY,
  UNDO_WINDOW_MS,
  UndoToastData,
} from '../../features/transactions/pending-deletes.service';
import { TransactionFormDialog } from '../../features/transactions/transaction-form-dialog';
import { UndoCountdown } from '../../features/transactions/undo-countdown';
import { SwapIcon } from '../../shared/ui/swap-icon';
import { AuthService } from '../auth/auth.service';
import { CurrentUserService } from '../auth/current-user.service';
import { isShortcutAllowed } from '../keyboard/shortcuts';
import { HideValuesService } from '../privacy/hide-values.service';
import { ThemeService } from '../theme/theme.service';
import { AccountSelector } from './account-selector';
import { NAV_ITEMS } from './nav-items';
import { NewTransactionService } from './new-transaction.service';

/**
 * A "moldura" das páginas logadas: menu lateral + topbar + <router-outlet>.
 * É criada uma vez; ao trocar de página só o conteúdo do outlet muda.
 */
@Component({
  selector: 'app-shell',
  imports: [
    AccountSelector,
    Button,
    ConfirmDialog,
    Drawer,
    NgTemplateOutlet,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    SwapIcon,
    Toast,
    Tooltip,
    TransactionFormDialog,
    UndoCountdown,
  ],
  templateUrl: './shell.html',
  // Atalhos de qualquer página: N = novo lançamento, O = ocultar/mostrar valores
  host: { '(document:keydown)': 'onKeydown($event)' },
})
export class Shell {
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  protected readonly hideValues = inject(HideValuesService);
  protected readonly newTransaction = inject(NewTransactionService);
  private readonly pendingDeletes = inject(PendingDeletesService);
  private readonly router = inject(Router);

  protected readonly undoToastKey = UNDO_TOAST_KEY;
  protected readonly undoWindowMs = UNDO_WINDOW_MS;

  private readonly currentUser = inject(CurrentUserService);

  protected readonly navItems = computed(() => NAV_ITEMS.filter((item) => !item.adminOnly || this.currentUser.isAdmin()));
  /** Gaveta do menu no celular. */
  protected readonly drawerOpen = signal(false);

  /** URL atual como signal (sem query string), atualizada a cada navegação. */
  private readonly path = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.currentPath()),
    ),
    { initialValue: this.currentPath() },
  );

  protected readonly pageTitle = computed(
    () => NAV_ITEMS.find((item) => item.route === this.path())?.label ?? 'Razão',
  );

  protected logout(): void {
    // Exclusões esperando o "Desfazer" vão agora, enquanto ainda há sessão para mandá-las
    this.pendingDeletes.flush();
    this.auth.logout();
  }

  protected undoDelete(message: ToastMessageOptions): void {
    this.pendingDeletes.undo((message.data as UndoToastData).pendingId);
  }

  /** O toast fechou (tempo acabou, X ou Desfazer). Depois do Desfazer, o commit não faz nada. */
  protected onUndoToastClose(message: ToastMessageOptions): void {
    this.pendingDeletes.commit((message.data as UndoToastData).pendingId);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!isShortcutAllowed(event)) return;
    const key = event.key.toLowerCase();
    if (key === 'n') {
      event.preventDefault();
      this.newTransaction.open();
    } else if (key === 'o') {
      event.preventDefault();
      this.hideValues.toggle();
    }
  }

  private currentPath(): string {
    return this.router.url.split('?')[0];
  }
}
