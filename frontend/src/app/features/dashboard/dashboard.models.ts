/**
 * Espelho do DashboardDto da API (GET /api/dashboard).
 * Hoje só tem a seção bancária; na Fase 4 entra "investments" ao lado.
 */
export interface DashboardData {
  accountId: string | null;
  year: number;
  month: number;
  banking: BankingSection;
}

export interface BankingSection {
  summary: DashboardSummary;
  spendingByCategory: CategorySpending[];
  monthlyEvolution: MonthlyEvolution[];
}

/** Valores do mês. Transferências entre contas não entram em receitas nem despesas. */
export interface DashboardSummary {
  /** Saldo no fim do mês (no mês atual, é o saldo de hoje). */
  balance: number;
  /** Sempre positivo. */
  income: number;
  /** Sempre positivo: é o total gasto. */
  expense: number;
  /** income − expense. */
  result: number;
}

export interface CategorySpending {
  /** null = "Sem categoria". */
  categoryId: string | null;
  name: string;
  icon: string;
  color: string;
  total: number;
  /** Percentual sobre o total de despesas do mês, com 1 casa decimal. */
  percentage: number;
}

export interface MonthlyEvolution {
  year: number;
  month: number;
  income: number;
  expense: number;
  result: number;
}
