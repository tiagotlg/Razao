import { Routes } from '@angular/router';

import { authGuard, guestGuard } from './core/auth/auth.guards';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    // Rota-pai: a moldura (menu + topbar). O authGuard aqui protege todas as filhas.
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./core/layout/shell').then((m) => m.Shell),
    children: [
      { path: '', loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard) },
      { path: 'extrato', loadComponent: () => import('./features/statement/statement').then((m) => m.Statement) },
      { path: 'lancamentos', loadComponent: () => import('./features/transactions/transactions').then((m) => m.Transactions) },
      { path: 'contas', loadComponent: () => import('./features/accounts/accounts').then((m) => m.Accounts) },
      { path: 'categorias', loadComponent: () => import('./features/categories/categories').then((m) => m.Categories) },
    ],
  },
  { path: '**', redirectTo: '' },
];
