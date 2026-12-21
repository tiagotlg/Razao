import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Params, Router } from '@angular/router';
import { finalize, map, Observable, shareReplay, throwError } from 'rxjs';

import { AccessTokenResponse, LoginRequest, Session } from './auth.models';

const STORAGE_KEY = 'razao.session';

/**
 * Sessão do usuário: login, tokens, renovação e logout.
 * O estado fica num signal; qualquer parte do app que ler isAuthenticated() é atualizada sozinha.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly session = signal<Session | null>(readStoredSession());

  /**
   * Logado = tem sessão salva. O accessToken pode até estar vencido: o interceptor
   * renova com o refreshToken na primeira chamada que receber 401.
   */
  readonly isAuthenticated = computed(() => this.session() !== null);
  readonly accessToken = computed(() => this.session()?.accessToken ?? null);

  /** Renovação em andamento, compartilhada: 5 chamadas com 401 ao mesmo tempo geram UM refresh só. */
  private refreshInFlight$: Observable<string> | null = null;

  login(request: LoginRequest): Observable<void> {
    return this.http
      .post<AccessTokenResponse>('/api/auth/login', request)
      .pipe(map((response) => this.saveSession(response)));
  }

  /** Troca o refreshToken por um accessToken novo e devolve o token novo. */
  refresh(): Observable<string> {
    const refreshToken = this.session()?.refreshToken;
    if (!refreshToken) {
      return throwError(() => new Error('Sem sessão para renovar.'));
    }

    this.refreshInFlight$ ??= this.http
      .post<AccessTokenResponse>('/api/auth/refresh', { refreshToken })
      .pipe(
        map((response) => {
          this.saveSession(response);
          return response.accessToken;
        }),
        finalize(() => (this.refreshInFlight$ = null)),
        shareReplay(1),
      );

    return this.refreshInFlight$;
  }

  /** @param queryParams recado para a tela de login (ex.: { senha: 'alterada' }). */
  logout(queryParams?: Params): void {
    localStorage.removeItem(STORAGE_KEY);
    this.session.set(null);
    void this.router.navigate(['/login'], { queryParams });
  }

  private saveSession(response: AccessTokenResponse): void {
    const session: Session = {
      accessToken: response.accessToken,
      refreshToken: response.refreshToken,
      expiresAt: Date.now() + response.expiresIn * 1000,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    this.session.set(session);
  }
}

function readStoredSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null; // JSON corrompido: trata como deslogado
  }
}
