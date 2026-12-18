import { NonNullableFormBuilder, Validators } from '@angular/forms';

import { HEX_COLOR_PATTERN } from '../../shared/validation-patterns';
import { AccountInput, AccountType } from './account.models';

/** Os mesmos limites do backend (AccountValidationRules). */
export const ACCOUNT_NAME_MAX_LENGTH = 100;
export const ACCOUNT_INSTITUTION_MAX_LENGTH = 100;
export const DEFAULT_ACCOUNT_COLOR = '#6366f1';

/**
 * O formulário da janela de criar/editar conta.
 * Fica numa função separada (e não dentro do componente) para dar para testar sem montar a tela,
 * igual ao buildAccountGroups da topbar.
 */
export function buildAccountForm(fb: NonNullableFormBuilder) {
  return fb.group({
    name: ['', [Validators.required,  Validators.maxLength(ACCOUNT_NAME_MAX_LENGTH)]],
    type: ['Checking' as AccountType],
    institution: ['',  Validators.maxLength(ACCOUNT_INSTITUTION_MAX_LENGTH)],
    initialBalance: [0,  Validators.required],
    color: [DEFAULT_ACCOUNT_COLOR, Validators.pattern(HEX_COLOR_PATTERN)],
  });
}

export type AccountForm = ReturnType<typeof buildAccountForm>;

/** Converte o valor do formulário no corpo que a API espera. Instituição vazia vira null. */
export function toAccountInput(value: ReturnType<AccountForm['getRawValue']>): AccountInput {
  const institution = value.institution.trim();
  return {
    name: value.name.trim(),
    type: value.type,
    institution: institution.length > 0 ? institution : null,
    initialBalance: value.initialBalance,
    color: value.color,
  };
}
