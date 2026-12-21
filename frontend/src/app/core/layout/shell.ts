import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Button } from 'primeng/button';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { Drawer } from 'primeng/drawer';
import { Toast } from 'primeng/toast';
import { Tooltip } from 'primeng/tooltip';
import { filter, map } from 'rxjs';

import { TransactionFormDialog } from '../../features/transactions/transaction-form-dialog';
import { AuthService } from '../auth/auth.service';
import { CurrentUserService } from '../auth/current-user.service';
import { ThemeService } from '../theme/theme.service';
import { AccountSelector } from './account-selector';
import { NAV_ITEMS } from './nav-items';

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
    Toast,
    Tooltip,
    TransactionFormDialog,
  ],
  templateUrl: './shell.html',
})
export class Shell {
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  private readonly router = inject(Router);

  private readonly currentUser = inject(CurrentUserService);

  protected readonly navItems = computed(() => NAV_ITEMS.filter((item) => !item.adminOnly || this.currentUser.isAdmin()));
  /** Gaveta do menu no celular. */
  protected readonly drawerOpen = signal(false);
  /** Janela "Novo lançamento" do botão + (disponível em qualquer página). */
  protected readonly newTransactionOpen = signal(false);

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

  private currentPath(): string {
    return this.router.url.split('?')[0];
  }
}
