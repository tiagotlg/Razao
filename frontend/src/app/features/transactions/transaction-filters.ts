import { toIsoDate, YearMonth } from '../../shared/month';
import { TransactionType } from './transaction.models';

/** O filtro "Tipo" da tela. "Transfer" junta as duas pernas (entrada e saída). */
export type TransactionTypeFilter = 'Income' | 'Expense' | 'Transfer';

export const TRANSACTION_TYPE_FILTER_OPTIONS: { value: TransactionTypeFilter; label: string }[] = [
  { value: 'Income', label: 'Receitas' },
  { value: 'Expense', label: 'Despesas' },
  { value: 'Transfer', label: 'Transferências' },
];

/** Quais tipos da API cada opção do filtro "Tipo" busca (?types=...). */
export const API_TYPES_BY_FILTER: Record<TransactionTypeFilter, TransactionType[]> = {
  Income: ['Income'],
  Expense: ['Expense'],
  Transfer: ['TransferIn', 'TransferOut'],
};

/** Tudo o que a tela de Lançamentos usa para filtrar. null / '' = sem esse filtro. */
export interface TransactionFilters {
  /** Vem do dropdown da topbar (null = Todas as contas). */
  accountId: string | null;
  month: YearMonth;
  categoryId: string | null;
  type: TransactionTypeFilter | null;
  search: string;
}

/** Parâmetros de GET /api/transactions, no formato que o httpResource aceita em "params". */
export type TransactionsQueryParams = Record<string, string | number | readonly string[]>;

/**
 * Transforma os filtros da tela nos parâmetros da API.
 * Ex.: dezembro/2026, página 1 → { from: '2026-12-01', to: '2026-12-31', page: 1, pageSize: 50 }
 */
export function buildTransactionsQuery(
  filters: TransactionFilters,
  page: number,
  pageSize: number,
): TransactionsQueryParams {
  const params: TransactionsQueryParams = {
    from: toIsoDate(filters.month.year, filters.month.month, new Date(filters.month.year, filters.month.month, 1).getDate()),
    to: toIsoDate(filters.month.year, filters.month.month, new Date(filters.month.year, filters.month.month, 0).getDate()),
    page: page,
    pageSize: pageSize,
  };

  if (filters.accountId) params['accountId'] = filters.accountId;
  if (filters.categoryId) params['categoryId'] = filters.categoryId;
  if (filters.type) params['types'] = API_TYPES_BY_FILTER[filters.type];
  if (filters.search.trim()) params['search'] = filters.search.trim();

  return params;
}
