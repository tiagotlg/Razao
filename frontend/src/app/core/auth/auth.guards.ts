import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from './auth.service';

/**
 * Rota só para quem NÃO está logado (a tela de login).
 * Já logado? Vai direto para a página inicial.
 */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.isAuthenticated() ? router.createUrlTree(['/']) : true;
};

/**
 * Rota só para quem ESTÁ logado (todo o resto do app).
 * Não logado? Vai para /login, levando o endereço que a pessoa tentou abrir em ?returnUrl=...
 * para o login poder voltar para lá depois.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.isAuthenticated() ? true : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
