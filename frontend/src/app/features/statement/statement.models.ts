/**
 * Income/Expense/TransferIn/TransferOut: linha normal, com sinal.
 * Transfer: linha neutra de "Todas as contas" (as duas pernas viram uma só: "Nubank → Itaú").
 */
export type StatementEntryKind = 'Income' | 'Expense' | 'TransferIn' | 'TransferOut' | 'Transfer';

/** Espelho do StatementDto da API (GET /api/statement). */
export interface StatementData {
  /** null = Todas as contas. */
  accountId: string | null;
  year: number;
  month: number;
  /** Saldo no último dia do mês anterior. */
  openingBalance: number;
  /** Saldo no último dia do mês. */
  closingBalance: number;
  /** Só dias com movimento, do mais recente para o mais antigo. */
  days: StatementDay[];
}

export interface StatementDay {
  /** "2026-12-15" */
  date: string;
  /** "Saldo do dia": depois de todos os lançamentos do dia. */
  balance: number;
  entries: StatementEntry[];
}

export interface StatementEntry {
  id: string;
  kind: StatementEntryKind;
  date: string;
  description: string;
  /** Sempre positivo. */
  amount: number;
  /** Efeito no saldo (0 na linha neutra de transferência). */
  signedAmount: number;
  accountId: string;
  accountName: string;
  categoryId: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
  categoryColor: string | null;
  /** Em transferências: a outra conta. */
  counterpartAccountId: string | null;
  counterpartAccountName: string | null;
  counterpartDeleted: boolean;
  transferGroupId: string | null;
}
