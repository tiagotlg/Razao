import { AccountType } from '../features/accounts/account.models';

/** Nomes em português dos tipos de conta (o enum AccountType do backend). */
const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  Checking: 'Corrente',
  Savings: 'Poupança',
  Digital: 'Digital',
};

/** Opções para o p-select do formulário de conta. */
export const ACCOUNT_TYPE_OPTIONS = (Object.keys(ACCOUNT_TYPE_LABELS) as AccountType[]).map((value) => ({
  value,
  label: ACCOUNT_TYPE_LABELS[value],
}));

export function accountTypeLabel(type: AccountType): string {
  return ACCOUNT_TYPE_LABELS[type] ?? type;
}
