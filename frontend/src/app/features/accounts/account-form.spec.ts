import { FormBuilder } from '@angular/forms';

import { buildAccountForm, toAccountInput } from './account-form';

describe('buildAccountForm', () => {
  const build = () => buildAccountForm(new FormBuilder().nonNullable);

  /** Um formulário todo preenchido corretamente; cada teste estraga um campo só. */
  const buildValid = () => {
    const form = build();
    form.setValue({
      name: 'Nubank',
      type: 'Digital',
      institution: 'Nu Pagamentos',
      initialBalance: 1000,
      color: '#8b5cf6',
    });
    return form;
  };

  it('aceita um formulário bem preenchido', () => {
    expect(buildValid().valid).toBe(true);
  });

  it('nome é obrigatório', () => {
    const form = buildValid();
    form.controls.name.setValue('');

    expect(form.controls.name.hasError('required')).toBe(true);
  });

  it('nome aceita até 100 caracteres', () => {
    const form = buildValid();

    form.controls.name.setValue('a'.repeat(100));
    expect(form.controls.name.valid).toBe(true);

    form.controls.name.setValue('a'.repeat(101));
    expect(form.controls.name.hasError('maxlength')).toBe(true);
  });

  it('instituição é opcional, mas tem limite de 100 caracteres', () => {
    const form = buildValid();

    form.controls.institution.setValue('');
    expect(form.controls.institution.valid).toBe(true);

    form.controls.institution.setValue('a'.repeat(101));
    expect(form.controls.institution.hasError('maxlength')).toBe(true);
  });

  it('saldo inicial é obrigatório, mas pode ser negativo (conta no cheque especial)', () => {
    const form = buildValid();

    // O p-inputnumber devolve null quando o campo é apagado
    form.controls.initialBalance.setValue(null as unknown as number);
    expect(form.controls.initialBalance.hasError('required')).toBe(true);

    form.controls.initialBalance.setValue(-250.5);
    expect(form.controls.initialBalance.valid).toBe(true);
  });

  it('cor precisa estar no formato #RRGGBB', () => {
    const form = buildValid();

    form.controls.color.setValue('vermelho');
    expect(form.controls.color.hasError('pattern')).toBe(true);

    form.controls.color.setValue('#F97316');
    expect(form.controls.color.valid).toBe(true);
  });
});

describe('toAccountInput', () => {
  it('tira espaços das pontas e transforma instituição vazia em null', () => {
    const input = toAccountInput({
      name: '  Itaú  ',
      type: 'Checking',
      institution: '   ',
      initialBalance: 500,
      color: '#f97316',
    });

    expect(input).toEqual({
      name: 'Itaú',
      type: 'Checking',
      institution: null,
      initialBalance: 500,
      color: '#f97316',
    });
  });
});
