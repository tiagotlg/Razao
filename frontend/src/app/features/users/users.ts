import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { Tag } from 'primeng/tag';

import { CurrentUserService } from '../../core/auth/current-user.service';
import { apiErrorMessage } from '../../shared/api-error';
import { PendingInvitation, UsersService } from './users.service';

/** Link pronto para mandar (WhatsApp etc.). */
interface ShareLink {
  title: string;
  email: string;
  url: string;
  validity: string;
}

/**
 * Página Usuários (só o administrador): convidar, cancelar convites e gerar links de nova senha.
 * Os links não são enviados por e-mail: você copia e manda para a pessoa.
 */
@Component({
  selector: 'app-users',
  imports: [ReactiveFormsModule, DatePipe, Button, Dialog, InputText, Tag],
  templateUrl: './users.html',
})
export class Users {
  protected readonly users = inject(UsersService);
  protected readonly currentUser = inject(CurrentUserService);
  private readonly messages = inject(MessageService);
  private readonly confirmation = inject(ConfirmationService);

  protected readonly list = computed(() => (this.users.overview.hasValue() ? this.users.overview.value().users : []));
  protected readonly invitations = computed(() =>
    this.users.overview.hasValue() ? this.users.overview.value().pendingInvitations : [],
  );

  protected readonly inviting = signal(false);
  protected readonly link = signal<ShareLink | null>(null);

  protected readonly inviteForm = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  protected invite(email = this.inviteForm.controls.email.value): void {
    if (this.inviteForm.invalid && email === this.inviteForm.controls.email.value) {
      this.inviteForm.markAllAsTouched();
      return;
    }

    this.inviting.set(true);
    this.users.invite(email).subscribe({
      next: (created) => {
        this.inviting.set(false);
        this.inviteForm.reset();
        this.link.set({
          title: 'Convite criado',
          email: created.email,
          url: `${location.origin}/convite#${created.token}`,
          validity: 'Vale por 7 dias, uma vez só.',
        });
      },
      error: (e: unknown) => {
        this.inviting.set(false);
        this.messages.add({ severity: 'error', summary: 'Não foi possível convidar', detail: apiErrorMessage(e) });
      },
    });
  }

  protected confirmRevoke(invitation: PendingInvitation): void {
    this.confirmation.confirm({
      header: 'Cancelar convite',
      message: `O link enviado para ${invitation.email} vai parar de funcionar.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Cancelar convite',
      rejectLabel: 'Voltar',
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', text: true },
      accept: () =>
        this.users.revoke(invitation.id).subscribe({
          next: () => this.messages.add({ severity: 'success', summary: 'Convite cancelado' }),
          error: (e: unknown) => this.messages.add({ severity: 'error', summary: 'Erro', detail: apiErrorMessage(e) }),
        }),
    });
  }

  protected resetPassword(user: { id: string; email: string }): void {
    this.users.passwordResetCode(user.id).subscribe({
      next: ({ code }) =>
        this.link.set({
          title: 'Link de nova senha',
          email: user.email,
          url: `${location.origin}/nova-senha#${code}`,
          validity: 'Vale por 1 dia, uma vez só. A senha atual continua funcionando até a pessoa trocar.',
        }),
      error: (e: unknown) => this.messages.add({ severity: 'error', summary: 'Erro', detail: apiErrorMessage(e) }),
    });
  }

  protected async copy(url: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(url);
      this.messages.add({ severity: 'success', summary: 'Link copiado' });
    } catch {
      this.messages.add({ severity: 'warn', summary: 'Não deu para copiar', detail: 'Selecione o link e copie com Ctrl+C.' });
    }
  }
}
