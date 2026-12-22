import { FormBuilder } from '@angular/forms';

import {
  applyModeRules,
  buildTransactionForm,
  requiredFieldsFor,
  toTransactionInput,
  toTransferInput,
  TransactionFormMode,
} from './transaction-form';

const sorted = (fields: readonly string[]) => [...fields].sort();

/** Formulário já com as regras do tipo aplicadas. */
function formFor(mode: TransactionFormMode) {
  const form = buildTransactionForm(new FormBuilder().nonNullable);
  form.controls.mode.setValue(mode);
  applyModeRules(form, mode);
  return form;
}

describe('requiredFieldsFor', () => {
  it('receita e despesa: conta, categoria, valor, data e descrição', () => {
    expect(sorted(requiredFieldsFor('Income'))).toEqual(['accountId', 'amount', 'categoryId', 'date', 'description']);
    expect(sorted(requiredFieldsFor('Expense'))).toEqual(['accountId', 'amount', 'categoryId', 'date', 'description']);
  });

  it('transferência: origem, destino, valor e data (descrição e categoria não)', () => {
    expect(sorted(requiredFieldsFor('Transfer'))).toEqual(['accountId', 'amount', 'date', 'toAccountId']);
  });
});

describe('applyModeRules', () => {
  it('despesa sem descrição é inválida; transferência sem descrição não', () => {
    expect(formFor('Expense').controls.description.hasError('required')).toBe(true);
    expect(formFor('Transfer').controls.description.hasError('required')).toBe(false);
  });

  it('conta de destino só é obrigatória na transferência', () => {
    expect(formFor('Transfer').controls.toAccountId.hasError('required')).toBe(true);
    expect(formFor('Expense').controls.toAccountId.hasError('required')).toBe(false);
  });

  it('trocar de tipo troca as regras', () => {
    const form = formFor('Transfer');
    form.controls.mode.setValue('Income');
    applyModeRules(form, 'Income');
    expect(form.controls.toAccountId.hasError('required')).toBe(false);
    expect(form.controls.description.hasError('required')).toBe(true);
  });

  it('valor precisa ser maior que zero; descrição tem limite de tamanho', () => {
    const form = formFor('Expense');
    form.controls.amount.setValue(0);
    expect(form.controls.amount.hasError('min')).toBe(true);
    form.controls.description.setValue('x'.repeat(201));
    expect(form.controls.description.hasError('maxlength')).toBe(true);
  });

  it('transferência para a mesma conta é inválida', () => {
    const form = formFor('Transfer');
    form.patchValue({ accountId: 'acc-1', toAccountId: 'acc-1' });
    expect(form.hasError('sameAccount')).toBe(true);
    form.patchValue({ toAccountId: 'acc-2' });
    expect(form.hasError('sameAccount')).toBe(false);
  });
});

describe('conversão para a API', () => {
  it('despesa: data em "AAAA-MM-DD", textos sem espaços, observação vazia vira null', () => {
    const form = formFor('Expense');
    form.patchValue({
      accountId: 'acc-1',
      categoryId: 'cat-1',
      amount: 12.5,
      date: new Date(2026, 11, 5),
      description: '  Mercado  ',
      notes: '   ',
    });
    expect(toTransactionInput(form.getRawValue())).toEqual({
      accountId: 'acc-1',
      categoryId: 'cat-1',
      type: 'Expense',
      amount: 12.5,
      date: '2026-12-05',
      description: 'Mercado',
      notes: null,
    });
  });

  it('transferência: descrição e observações vazias viram null', () => {
    const form = formFor('Transfer');
    form.patchValue({ accountId: 'acc-1', toAccountId: 'acc-2', amount: 100, date: new Date(2026, 0, 31), description: '', notes: '  ' });
    expect(toTransferInput(form.getRawValue())).toEqual({
      fromAccountId: 'acc-1',
      toAccountId: 'acc-2',
      amount: 100,
      date: '2026-01-31',
      description: null,
      notes: null,
    });
  });

  it('transferência: as observações vão junto', () => {
    const form = formFor('Transfer');
    form.patchValue({ accountId: 'acc-1', toAccountId: 'acc-2', amount: 100, date: new Date(2026, 0, 31), notes: ' Reserva ' });
    expect(toTransferInput(form.getRawValue()).notes).toBe('Reserva');
  });
});
