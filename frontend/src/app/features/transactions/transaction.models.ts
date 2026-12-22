/** Os 4 tipos da API. Transferência entre contas gera duas linhas ("pernas"): TransferOut e TransferIn. */
export type TransactionType = 'Income' | 'Expense' | 'TransferIn' | 'TransferOut';

/** Um lançamento como a API devolve (TransactionDto). */
export interface Transaction {
  id: string;
  accountId: string;
  accountName: string;
  categoryId: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
  categoryColor: string | null;
  type: TransactionType;
  /** Sempre positivo. */
  amount: number;
  /** Com sinal: + entrada (receita, transferência recebida), − saída. Use este para mostrar. */
  signedAmount: number;
  /** "2026-12-17" (DateOnly). */
  date: string;
  description: string;
  notes: string | null;
  /** Preenchido nas duas pernas de uma transferência; é o que liga uma à outra. */
  transferGroupId: string | null;
}

export function isTransfer(transaction: Transaction): boolean {
  return transaction.transferGroupId !== null;
}

/** Corpo do POST /api/transactions (só receita e despesa). */
export interface TransactionInput {
  accountId: string;
  categoryId: string | null;
  type: 'Income' | 'Expense';
  amount: number;
  /** "2026-12-17" */
  date: string;
  description: string;
  notes: string | null;
}

/** Corpo do PUT /api/transactions/{id}: igual ao de criar, sem a conta (ela não muda na edição). */
export type TransactionUpdateInput = Omit<TransactionInput, 'accountId'>;

/** Corpo do POST /api/transactions/transfers: a API cria as duas pernas. */
export interface TransferInput {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  date: string;
  description: string | null;
  /** Observações: vão nas duas pernas. */
  notes: string | null;
}
