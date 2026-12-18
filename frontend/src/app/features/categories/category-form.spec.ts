import { AbstractControl, FormBuilder, FormGroup } from '@angular/forms';

import { buildCategoryForm, DEFAULT_CATEGORY_COLOR, DEFAULT_CATEGORY_ICON, toCategoryInput } from './category-form';

/** Acessa um campo pelo nome sem depender do tipo do formulário. */
const field = (form: FormGroup, name: string): AbstractControl => form.get(name)!;
describe('buildCategoryForm', () => {
  const build = () => buildCategoryForm(new FormBuilder().nonNullable);

  /** Um formulário todo preenchido corretamente; cada teste estraga um campo só. */
  const buildValid = () => {
    const form = build();
    field(form, 'name').setValue('Pets');
    field(form, 'kind').setValue('Expense');
    field(form, 'icon').setValue('heart');
    field(form, 'color').setValue('#f97316');
    return form;
  };

  it('tem os 4 campos: name, kind, icon e color', () => {
    const form = build();

    expect(Object.keys(form.controls).sort()).toEqual(['color', 'icon', 'kind', 'name']);
  });

  it('começa como despesa, com o ícone e a cor padrão', () => {
    const form = build();

    expect(form.getRawValue()).toEqual({
      name: '',
      kind: 'Expense',
      icon: DEFAULT_CATEGORY_ICON,
      color: DEFAULT_CATEGORY_COLOR,
    });
  });

  it('aceita um formulário bem preenchido', () => {
    expect(buildValid().valid).toBe(true);
  });

  it('nome é obrigatório', () => {
    const form = buildValid();
    field(form, 'name').setValue('');

    expect(field(form, 'name').hasError('required')).toBe(true);
  });

  it('nome aceita até 60 caracteres', () => {
    const form = buildValid();

    field(form, 'name').setValue('a'.repeat(60));
    expect(field(form, 'name').valid).toBe(true);

    field(form, 'name').setValue('a'.repeat(61));
    expect(field(form, 'name').hasError('maxlength')).toBe(true);
  });

  it('cor precisa estar no formato #RRGGBB', () => {
    const form = buildValid();

    field(form, 'color').setValue('laranja');
    expect(field(form, 'color').hasError('pattern')).toBe(true);
  });

  it('volta para os valores iniciais no reset (nonNullable)', () => {
    const form = buildValid();
    form.reset();

    expect(field(form, 'name').value).toBe('');
    expect(field(form, 'kind').value).toBe('Expense');
  });
});

describe('toCategoryInput', () => {
  it('tira os espaços das pontas do nome', () => {
    expect(toCategoryInput({ name: '  Pets ', kind: 'Expense', icon: 'heart', color: '#f97316' })).toEqual({
      name: 'Pets',
      kind: 'Expense',
      icon: 'heart',
      color: '#f97316',
    });
  });
});
