import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { Password } from 'primeng/password';

import { AuthService } from '../../../core/auth/auth.service';
import { apiErrorMessage } from '../../../shared/api-error';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, Button, InputText, Message, Password],
  templateUrl: './login.html',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Vem da URL (?returnUrl=/extrato) graças ao withComponentInputBinding() no app.config. */
  readonly returnUrl = input<string>();
  /** ?senha=alterada: veio da tela de nova senha. */
  readonly senha = input<string>();

  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.error.set(null);

    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => void this.router.navigateByUrl(this.returnUrl() || '/'),
      error: (e: HttpErrorResponse) => {
        this.error.set(e.status === 401 ? 'E-mail ou senha inválidos.' : apiErrorMessage(e));
        this.submitting.set(false);
      },
    });
  }
}
