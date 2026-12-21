import { Routes } from '@angular/router';

import { authGuard, guestGuard } from './core/auth/auth.guards';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    // Links que o administrador manda (convite e nova senha). Abertos para todos: a prova é o código no link.
    path: 'convite',
    data: { mode: 'invite' },
    loadComponent: () => import('./features/auth/set-password/set-password').then((m) => m.SetPassword),
  },
  {
    path: 'nova-senha',
    data: { mode: 'reset' },
    loadComponent: () => import('./features/auth/set-password/set-password').then((m) => m.SetPassword),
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
      { path: 'usuarios', loadComponent: () => import('./features/users/users').then((m) => m.Users) },
      { path: 'categorias', loadComponent: () => import('./features/categories/categories').then((m) => m.Categories) },
    ],
  },
  { path: '**', redirectTo: '' },
];
