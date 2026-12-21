import { DashboardSummary } from './dashboard.models';

/** Como o valor do card é pintado: verde, vermelho ou a cor normal do texto. */
export type CardTone = 'positive' | 'negative' | 'neutral';

export type SummaryCardKey = 'balance' | 'income' | 'expense' | 'result';

/** Um card do topo do Dashboard, já pronto para desenhar. */
export interface SummaryCard {
  key: SummaryCardKey;
  label: string;
  /** O valor COMO APARECE na tela (com o sinal que o usuário deve ver). */
  value: number;
  tone: CardTone;
}

/** Maior que zero → verde; menor → vermelho; zero → cor normal. */
export function toneOf(value: number): CardTone {
  if (value > 0) return 'positive';
  if (value < 0) return 'negative';
  return 'neutral';
}

/**
 * Os 4 cards, nesta ordem: Saldo, Receitas, Despesas, Resultado.
 * Regras:
 * - Saldo: o valor como vem; vermelho só se negativo (saldo positivo não é "ganho", fica na cor normal).
 * - Receitas: o valor como vem; verde quando há receita.
 * - Despesas: a API manda positivo, mas a tela mostra com sinal de menos; vermelho quando há gasto.
 * - Resultado: o valor como vem; verde, vermelho ou normal conforme o sinal.
 */
export function buildSummaryCards(summary: DashboardSummary): SummaryCard[] {
  return [
    { key: 'balance', label: 'Saldo', value: summary.balance, tone: summary.balance < 0 ? 'negative' : 'neutral' },
    { key: 'income', label: 'Receitas', value: summary.income, tone: toneOf(summary.income) },
    { key: 'expense', label: 'Despesas', value: -summary.expense, tone: toneOf(-summary.expense) },
    { key: 'result', label: 'Resultado', value: summary.result, tone: toneOf(summary.result) },
  ];
}
