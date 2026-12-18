import { Component, computed, effect, inject, input, model, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { Button } from 'primeng/button';
import { Checkbox } from 'primeng/checkbox';
import { DatePicker } from 'primeng/datepicker';
import { Dialog } from 'primeng/dialog';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { Select } from 'primeng/select';
import { SelectButton } from 'primeng/selectbutton';
import { Textarea } from 'primeng/textarea';
import { Observable } from 'rxjs';

import { SelectedAccountService } from '../../core/account-selection/selected-account.service';
import { apiErrorMessage } from '../../shared/api-error';
import { categoryIconClass } from '../../shared/category-icons';
import { isoToDate } from '../../shared/month';
import { AccountsService } from '../accounts/accounts.service';
import { CategoriesService } from '../categories/categories.service';
import {
  applyModeRules,
  buildTransactionForm,
  DESCRIPTION_MAX_LENGTH,
  NOTES_MAX_LENGTH,
  toTransactionInput,
  toTransactionUpdateInput,
  toTransferInput,
  TRANSACTION_MODE_OPTIONS,
  TransactionFormMode,
} from './transaction-form';
import { Transaction } from './transaction.models';
import { TransactionsService } from './transactions.service';

/**
 * Janela de lançamento: receita, despesa ou transferência.
 * <app-transaction-form-dialog [(visible)]="aberta" [transaction]="lancamentoOuNull" />
 * transaction = null → criar (botão + da topbar); um lançamento → editar (✎ em Lançamentos).
 */
@Component({
  selector: 'app-transaction-form-dialog',
  imports: [
    Button,
    Checkbox,
    DatePicker,
    Dialog,
    FormsModule,
    InputNumber,
    InputText,
    Message,
    ReactiveFormsModule,
    Select,
    SelectButton,
    Textarea,
  ],
  templateUrl: './transaction-form-dialog.html',
})
export class TransactionFormDialog {
  private readonly transactions = inject(TransactionsService);
  private readonly accounts = inject(AccountsService);
  private readonly categories = inject(CategoriesService);
  private readonly selectedAccount = inject(SelectedAccountService);
  private readonly messages = inject(MessageService);

  readonly visible = model(false);
  readonly transaction = input<Transaction | null>(null);

  protected readonly form = buildTransactionForm(inject(NonNullableFormBuilder));
  protected readonly iconClass = categoryIconClass;
  protected readonly descriptionMaxLength = DESCRIPTION_MAX_LENGTH;
  protected readonly notesMaxLength = NOTES_MAX_LENGTH;

  /** O tipo escolhido, como signal, para o template e os computed. */
  protected readonly mode = toSignal(this.form.controls.mode.valueChanges, {
    initialValue: this.form.controls.mode.value,
  });

  /** "Continuar adicionando": marcado, a janela fica aberta e limpa depois de salvar. */
  protected readonly keepAdding = signal(false);
  protected readonly saving = signal(false);
  protected readonly apiError = signal<string | null>(null);
  /** O DatePicker não deixa escolher depois de hoje (a API também recusa data no futuro). */
  protected readonly maxDate = signal(new Date());

  protected readonly isEditing = computed(() => this.transaction() !== null);

  /** Na edição, não dá para virar transferência (a API não converte). */
  protected readonly modeOptions = computed(() =>
    this.isEditing() ? TRANSACTION_MODE_OPTIONS.filter((o) => o.value !== 'Transfer') : TRANSACTION_MODE_OPTIONS,
  );

  /** Contas ativas; na edição, inclui a conta do lançamento mesmo que esteja arquivada. */
  protected readonly accountOptions = computed(() => {
    const all = this.accounts.list.hasValue() ? this.accounts.list.value() : [];
    const editingAccountId = this.transaction()?.accountId;
    return all.filter((a) => !a.isArchived || a.id === editingAccountId);
  });

  /** Só as categorias do tipo escolhido (receita → categorias de receita). */
  protected readonly categoryOptions = computed(() => {
    const all = this.categories.list.hasValue() ? this.categories.list.value() : [];
    const kind = this.mode() === 'Income' ? 'Income' : 'Expense';
    return all.filter((c) => c.kind === kind);
  });

  constructor() {
    // Toda vez que a janela abre, o formulário recomeça: vazio (criar) ou com o lançamento (editar)
    effect(() => {
      if (!this.visible()) return;
      const transaction = this.transaction();
      untracked(() => this.resetForm(transaction));
    });

    // Trocou o tipo: troca as regras dos campos e tira a categoria se ela for do outro tipo
    this.form.controls.mode.valueChanges.pipe(takeUntilDestroyed()).subscribe((mode) => this.onModeChange(mode));
  }

  protected showError(field: keyof typeof this.form.controls, error: string): boolean {
    const control = this.form.controls[field];
    return control.touched && control.hasError(error);
  }

  protected showSameAccountError(): boolean {
    return this.form.controls.toAccountId.touched && this.form.hasError('sameAccount');
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    // getRawValue: inclui a conta mesmo desabilitada (na edição)
    const value = this.form.getRawValue();
    const editing = this.transaction();

    let request: Observable<unknown>;
    let summary: string;
    if (editing) {
      request = this.transactions.update(editing.id, toTransactionUpdateInput(value));
      summary = 'Lançamento atualizado';
    } else if (value.mode === 'Transfer') {
      request = this.transactions.createTransfer(toTransferInput(value));
      summary = 'Transferência criada';
    } else {
      request = this.transactions.create(toTransactionInput(value));
      summary = value.mode === 'Income' ? 'Receita criada' : 'Despesa criada';
    }

    this.saving.set(true);
    this.apiError.set(null);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.messages.add({ severity: 'success', summary, detail: value.description.trim() || undefined });
        if (!editing && this.keepAdding()) {
          this.prepareNext();
        } else {
          this.visible.set(false);
        }
      },
      error: (error) => {
        this.saving.set(false);
        this.apiError.set(apiErrorMessage(error, 'Não foi possível salvar o lançamento.'));
      },
    });
  }

  private onModeChange(mode: TransactionFormMode): void {
    applyModeRules(this.form, mode);
    const categoryId = this.form.controls.categoryId.value;
    if (!categoryId) return;
    const stillValid = this.categoryOptions().some((c) => c.id === categoryId);
    if (mode === 'Transfer' || !stillValid) this.form.controls.categoryId.setValue(null);
  }

  private resetForm(transaction: Transaction | null): void {
    this.apiError.set(null);
    this.maxDate.set(new Date());

    if (transaction) {
      this.form.reset({
        mode: transaction.type === 'Income' ? 'Income' : 'Expense',
        accountId: transaction.accountId,
        toAccountId: '',
        categoryId: transaction.categoryId,
        amount: transaction.amount,
        date: isoToDate(transaction.date),
        description: transaction.description,
        notes: transaction.notes ?? '',
      });
      // A conta de um lançamento não muda na edição (UpdateTransactionRequest não tem AccountId)
      this.form.controls.accountId.disable();
    } else {
      this.form.controls.accountId.enable();
      // Já vem com a conta escolhida na topbar, se for uma conta ativa
      const selectedId = this.selectedAccount.selectedId();
      const accountId = this.accountOptions().some((a) => a.id === selectedId) ? (selectedId ?? '') : '';
      this.form.reset({
        mode: 'Expense',
        accountId,
        toAccountId: '',
        categoryId: null,
        amount: null,
        date: new Date(),
        description: '',
        notes: '',
      });
    }
    applyModeRules(this.form, this.form.controls.mode.value);
  }

  /** Depois de salvar com "Continuar adicionando": mantém tipo, contas e data; limpa o resto. */
  private prepareNext(): void {
    this.form.patchValue({ categoryId: null, amount: null, description: '', notes: '' });
    this.form.markAsPristine();
    this.form.markAsUntouched();
    // Cursor de volta no valor, para já digitar o próximo
    setTimeout(() => document.getElementById('transaction-amount')?.focus());
  }
}
