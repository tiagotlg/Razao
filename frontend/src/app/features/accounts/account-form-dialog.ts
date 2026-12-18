import { Component, effect, inject, input, model, signal, untracked } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { ColorPicker } from 'primeng/colorpicker';
import { Dialog } from 'primeng/dialog';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { Select } from 'primeng/select';
import { Observable } from 'rxjs';

import { ACCOUNT_TYPE_OPTIONS } from '../../shared/account-type';
import { apiErrorMessage } from '../../shared/api-error';
import {
  ACCOUNT_INSTITUTION_MAX_LENGTH,
  ACCOUNT_NAME_MAX_LENGTH,
  DEFAULT_ACCOUNT_COLOR,
  buildAccountForm,
  toAccountInput,
} from './account-form';
import { Account } from './account.models';
import { AccountsService } from './accounts.service';

/**
 * Janela de criar/editar conta.
 * Uso: <app-account-form-dialog [(visible)]="aberta" [account]="contaOuNull" />
 * account = null → criar; account = uma conta → editar.
 */
@Component({
  selector: 'app-account-form-dialog',
  imports: [Button, ColorPicker, Dialog, InputNumber, InputText, Message, ReactiveFormsModule, Select],
  templateUrl: './account-form-dialog.html',
})
export class AccountFormDialog {
  private readonly accounts = inject(AccountsService);
  private readonly messages = inject(MessageService);

  readonly visible = model(false);
  readonly account = input<Account | null>(null);

  protected readonly form = buildAccountForm(inject(NonNullableFormBuilder));
  protected readonly typeOptions = ACCOUNT_TYPE_OPTIONS;
  protected readonly nameMaxLength = ACCOUNT_NAME_MAX_LENGTH;
  protected readonly institutionMaxLength = ACCOUNT_INSTITUTION_MAX_LENGTH;

  protected readonly saving = signal(false);
  /** Erro devolvido pela API (ex.: validação do backend), mostrado dentro da janela. */
  protected readonly apiError = signal<string | null>(null);

  constructor() {
    // Toda vez que a janela abre, o formulário recomeça: vazio (criar) ou com os dados da conta (editar)
    effect(() => {
      if (!this.visible()) return;
      const account = this.account();
      untracked(() => this.resetForm(account));
    });
  }

  protected isEditing(): boolean {
    return this.account() !== null;
  }

  /** Mostra o erro de um campo só depois que a pessoa mexeu nele (ou tentou salvar). */
  protected showError(field: keyof typeof this.form.controls, error: string): boolean {
    const control = this.form.controls[field];
    return control.touched && control.hasError(error);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const input = toAccountInput(this.form.getRawValue());
    const account = this.account();
    const request: Observable<unknown> = account
      ? this.accounts.update(account.id, input)
      : this.accounts.create(input);

    this.saving.set(true);
    this.apiError.set(null);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.messages.add({
          severity: 'success',
          summary: account ? 'Conta atualizada' : 'Conta criada',
          detail: input.name,
        });
        this.visible.set(false);
      },
      error: (error) => {
        this.saving.set(false);
        this.apiError.set(apiErrorMessage(error, 'Não foi possível salvar a conta.'));
      },
    });
  }

  private resetForm(account: Account | null): void {
    this.apiError.set(null);
    this.form.reset({
      name: account?.name ?? '',
      type: account?.type ?? 'Checking',
      institution: account?.institution ?? '',
      initialBalance: account?.initialBalance ?? 0,
      color: account?.color ?? DEFAULT_ACCOUNT_COLOR,
    });
  }
}
