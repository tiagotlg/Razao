import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';

import { authGuard, guestGuard } from './auth.guards';
import { AuthService } from './auth.service';

/** Roda um guard com um AuthService falso, logado ou não. */
function runGuard(guard: typeof authGuard, loggedIn: boolean, url = '/') {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: AuthService, useValue: { isAuthenticated: signal(loggedIn) } },
    ],
  });

  const state = { url } as RouterStateSnapshot;
  return TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, state));
}

function serialize(result: unknown): string {
  return result instanceof UrlTree ? TestBed.inject(Router).serializeUrl(result) : String(result);
}

describe('guestGuard', () => {
  it('libera a tela de login para quem não está logado', () => {
    expect(runGuard(guestGuard, false)).toBe(true);
  });

  it('manda quem já está logado para a página inicial', () => {
    expect(serialize(runGuard(guestGuard, true))).toBe('/');
  });
});

describe('authGuard', () => {
  it('libera quem está logado', () => {
    expect(runGuard(authGuard, true, '/extrato')).toBe(true);
  });

  it('manda quem não está logado para /login', () => {
    expect(serialize(runGuard(authGuard, false, '/')).startsWith('/login')).toBe(true);
  });

  it('leva o endereço pedido em returnUrl', () => {
    expect(serialize(runGuard(authGuard, false, '/extrato'))).toBe('/login?returnUrl=%2Fextrato');
  });
});
