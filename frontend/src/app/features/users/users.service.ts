import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';

/** Espelho do UsersOverviewDto da API. */
export interface UsersOverview {
  users: { id: string; email: string }[];
  pendingInvitations: PendingInvitation[];
}

export interface PendingInvitation {
  id: string;
  email: string;
  expiresAt: string;
  isExpired: boolean;
}

/** Só o administrador usa (a API responde 403 para os outros). */
@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly http = inject(HttpClient);

  readonly overview = httpResource<UsersOverview>(() => '/api/users');

  reload(): void {
    this.overview.reload();
  }

  /** Devolve o código do link. Ele só aparece aqui: o banco guarda apenas o hash. */
  invite(email: string): Observable<{ email: string; token: string; expiresAt: string }> {
    return this.http.post<{ email: string; token: string; expiresAt: string }>('/api/users/invitations', { email })
      .pipe(tap(() => this.reload()));
  }

  revoke(id: string): Observable<void> {
    return this.http.delete<void>(`/api/users/invitations/${id}`).pipe(tap(() => this.reload()));
  }

  passwordResetCode(userId: string): Observable<{ code: string }> {
    return this.http.post<{ code: string }>(`/api/users/${userId}/password-reset`, null);
  }
}
