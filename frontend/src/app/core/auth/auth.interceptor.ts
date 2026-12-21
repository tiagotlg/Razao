import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';

import { AuthService } from './auth.service';

/** Rotas de autenticação: não levam token e um 401 delas não dispara renovação. */
const AUTH_ROUTES = ['/api/auth/login', '/api/auth/refresh', '/api/auth/accept-invitation', '/api/auth/reset-password'];

/**
 * Coloca "Authorization: Bearer ..." em toda chamada /api.
 * Se a API responder 401 (token vencido), renova uma vez e repete a chamada.
 * Se a renovação falhar (refreshToken vencido também), faz logout.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/') || AUTH_ROUTES.some((route) => req.url.startsWith(route))) {
    return next(req);
  }

  const auth = inject(AuthService);

  return next(withToken(req, auth.accessToken())).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401 || !auth.isAuthenticated()) {
        return throwError(() => error);
      }

      return auth.refresh().pipe(
        catchError((refreshError: unknown) => {
          auth.logout();
          return throwError(() => refreshError);
        }),
        switchMap((newToken) => next(withToken(req, newToken))),
      );
    }),
  );
};

function withToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}
