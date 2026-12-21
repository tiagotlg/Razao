import { MonthlyEvolution } from './dashboard.models';

/** Abreviações dos meses, na ordem: posição 0 = janeiro. */
export const MONTH_ABBREVIATIONS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** As cores mudam com o tema; por isso entram como parâmetro (a função continua pura). */
export interface EvolutionColors {
  income: string;
  expense: string;
}

/** O [data] do <p-chart type="bar">: um rótulo por mês e uma série (dataset) por barra do grupo. */
export interface EvolutionChartData {
  labels: string[];
  datasets: { label: string; data: number[]; backgroundColor: string }[];
}

/**
 * Monta as barras agrupadas da evolução mensal.
 * - Rótulos no formato "jan/26" (abreviação + os 2 últimos dígitos do ano).
 * - Duas séries, nesta ordem: "Receitas" e depois "Despesas" (despesa positiva: a barra cresce para cima).
 * - Os meses chegam da API do mais antigo para o mais recente; a ordem é mantida.
 */
export function buildEvolutionChartData(months: MonthlyEvolution[], colors: EvolutionColors): EvolutionChartData {
  return {
    labels: months.map((o) => `${MONTH_ABBREVIATIONS[o.month - 1]}/${String(o.year).slice(-2)}`),
    datasets: [
      { label: 'Receitas', data: months.map((o) => o.income), backgroundColor: colors.income },
      { label: 'Despesas', data: months.map((o) => o.expense), backgroundColor: colors.expense },
    ],
  };
}
