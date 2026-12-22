import { NonNullableFormBuilder, ValidatorFn, Validators } from '@angular/forms';

import { dateToIso } from '../../shared/month';
import { TransactionInput, TransactionUpdateInput, TransferInput } from './transaction.models';

/** As três "formas" da janela. Transferência vira duas pernas na API. */
export type TransactionFormMode = 'Income' | 'Expense' | 'Transfer';

export const TRANSACTION_MODE_OPTIONS: { value: TransactionFormMode; label: string }[] = [
  { value: 'Expense', label: 'Despesa' },
  { value: 'Income', label: 'Receita' },
  { value: 'Transfer', label: 'Transferência' },
];

/** Mesmos limites do TransactionValidationRules no backend. */
export const DESCRIPTION_MAX_LENGTH = 200;
export const NOTES_MAX_LENGTH = 1000;

/** Campos que são obrigatórios em alguns tipos e não em outros. */
export type TransactionRequiredField = 'accountId' | 'toAccountId' | 'categoryId' | 'amount' | 'date' | 'description';

/**
 * Quais campos são obrigatórios em cada tipo de lançamento.
 * Receita/Despesa: CreateTransactionValidator. Transferência: CreateTransferValidator.
 */
export function requiredFieldsFor(mode: TransactionFormMode): readonly TransactionRequiredField[] {
  if (mode === 'Transfer') return ['accountId', 'amount', 'date', 'toAccountId']
  
  // Receita e despesa: a categoria identifica o lançamento nas listas e no Dashboard
  return ['accountId', 'categoryId', 'amount', 'date', 'description'];
}

/** Transferência: origem e destino não podem ser a mesma conta (erro "sameAccount" no formulário). */
export const differentAccountsValidator: ValidatorFn = (group) => {
  const mode = group.get('mode')?.value;
  const from = group.get('accountId')?.value;
  const to = group.get('toAccountId')?.value;
  return mode === 'Transfer' && from && from === to ? { sameAccount: true } : null;
};

export function buildTransactionForm(fb: NonNullableFormBuilder) {
  return fb.group(
    {
      mode: ['Expense' as TransactionFormMode],
      /** Na transferência, é a conta de ORIGEM. */
      accountId: [''],
      toAccountId: [''],
      categoryId: [null as string | null],
      amount: [null as number | null],
      date: [new Date()],
      description: [''],
      notes: ['', Validators.maxLength(NOTES_MAX_LENGTH)],
    },
    { validators: differentAccountsValidator },
  );
}

export type TransactionForm = ReturnType<typeof buildTransactionForm>;
export type TransactionFormValue = ReturnType<TransactionForm['getRawValue']>;

/** Validadores que valem em qualquer tipo; o "required" entra por cima, conforme requiredFieldsFor. */
const BASE_VALIDATORS: Record<TransactionRequiredField, ValidatorFn[]> = {
  accountId: [],
  toAccountId: [],
  categoryId: [],
  amount: [Validators.min(0.01)],
  date: [],
  description: [Validators.maxLength(DESCRIPTION_MAX_LENGTH)],
};

/** Troca os validadores dos campos quando o tipo muda (o formulário "muda de forma"). */
export function applyModeRules(form: TransactionForm, mode: TransactionFormMode): void {
  const required = requiredFieldsFor(mode);
  for (const field of Object.keys(BASE_VALIDATORS) as TransactionRequiredField[]) {
    const control = form.controls[field];
    control.setValidators(required.includes(field) ? [Validators.required, ...BASE_VALIDATORS[field]] : BASE_VALIDATORS[field]);
    control.updateValueAndValidity({ emitEvent: false });
  }
  form.updateValueAndValidity({ emitEvent: false });
}

export function toTransactionInput(value: TransactionFormValue): TransactionInput {
  return {
    accountId: value.accountId,
    ...toTransactionUpdateInput(value),
  };
}

export function toTransactionUpdateInput(value: TransactionFormValue): TransactionUpdateInput {
  return {
    categoryId: value.categoryId ?? null,
    type: value.mode === 'Income' ? 'Income' : 'Expense',
    amount: value.amount ?? 0,
    date: dateToIso(value.date),
    description: value.description.trim(),
    notes: value.notes.trim() || null,
  };
}

export function toTransferInput(value: TransactionFormValue): TransferInput {
  return {
    fromAccountId: value.accountId,
    toAccountId: value.toAccountId,
    amount: value.amount ?? 0,
    date: dateToIso(value.date),
    description: value.description.trim() || null,
    notes: value.notes.trim() || null,
  };
}
