/** Espelho do AccountDto da API (Razao.Application.Accounts.AccountDto). */
export type AccountType = 'Checking' | 'Savings' | 'Digital';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  institution: string | null;
  currency: string;
  initialBalance: number;
  currentBalance: number;
  color: string;
  isArchived: boolean;
}
