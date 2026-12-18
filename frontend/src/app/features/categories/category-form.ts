import { NonNullableFormBuilder, Validators } from '@angular/forms';

import { HEX_COLOR_PATTERN } from '../../shared/validation-patterns';
import { CategoryInput, CategoryKind } from './category.models';

/** Os mesmos limites do backend (CreateCategoryValidator / UpdateCategoryValidator). */
export const CATEGORY_NAME_MAX_LENGTH = 60;
export const DEFAULT_CATEGORY_ICON = 'tag';
export const DEFAULT_CATEGORY_COLOR = '#94a3b8';

/**
 * O formulário da janela de criar/editar categoria.
 * Mesmo padrão do buildAccountForm: função separada, testável sem montar a tela.
 */
export function buildCategoryForm(fb: NonNullableFormBuilder) {
  return fb.group({
      name: ['', [Validators.required,  Validators.maxLength(CATEGORY_NAME_MAX_LENGTH)]],
      kind: ['Expense' as CategoryKind],
      icon: [DEFAULT_CATEGORY_ICON],
      color: [DEFAULT_CATEGORY_COLOR, Validators.pattern(HEX_COLOR_PATTERN)],
    });
}

export type CategoryForm = ReturnType<typeof buildCategoryForm>;

/** Converte o valor do formulário no corpo que a API espera. */
export function toCategoryInput(value: { name: string; kind: CategoryKind; icon: string; color: string }): CategoryInput {
  return {
    name: value.name.trim(),
    kind: value.kind,
    icon: value.icon,
    color: value.color,
  };
}
