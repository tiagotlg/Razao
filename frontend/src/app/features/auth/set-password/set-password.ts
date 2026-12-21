import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Button } from 'primeng/button';
import { Message } from 'primeng/message';
import { Password } from 'primeng/password';
import { switchMap } from 'rxjs';

import { AuthService } from '../../../core/auth/auth.service';
import { apiErrorMessage } from '../../../shared/api-error';
import { passwordsMatch } from '../../../shared/password-match';

type Mode = 'invite' | 'reset';

/**
 * Tela aberta pelos links que o administrador manda:
 * /convite#código (criar a conta) e /nova-senha#código (trocar a senha).
 * O código vem depois do "#": essa parte não é enviada ao servidor, então não aparece em logs.
 */
@Component({
  selector: 'app-set-password',
  imports: [ReactiveFormsModule, Button, Message, Password],
  templateUrl: './set-password.html',
})
export class SetPassword {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  /** Vem do "data" da rota (app.routes.ts). */
  readonly mode = input.required<Mode>();

  /** Lido uma vez e tirado da barra de endereço, para não ficar no histórico do navegador. */
  private readonly code = inject(ActivatedRoute).snapshot.fragment ?? '';

  protected readonly hasCode = this.code.length > 0;
  protected readonly title = computed(() => (this.mode() === 'invite' ? 'Crie a sua senha' : 'Escolha uma senha nova'));
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirm: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  constructor() {
    if (this.hasCode) history.replaceState(history.state, '', location.pathname);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    const password = this.form.controls.password.value;

    const done = { error: (e: unknown) => this.fail(e) };
    if (this.mode() === 'invite') {
      this.http
        .post<{ email: string }>('/api/auth/accept-invitation', { token: this.code, password })
        .pipe(switchMap(({ email }) => this.auth.login({ email, password })))
        // Recarrega a página: nada do usuário anterior (se havia alguém logado neste navegador) fica em memória.
        .subscribe({ ...done, next: () => window.location.assign('/') });
    } else {
      this.http
        .post('/api/auth/reset-password', { code: this.code, newPassword: password })
        .subscribe({ ...done, next: () => this.auth.logout({ senha: 'alterada' }) });
    }
  }

  private fail(e: unknown): void {
    this.error.set(apiErrorMessage(e, 'Não foi possível salvar a senha. Tente novamente.'));
    this.submitting.set(false);
  }
}
