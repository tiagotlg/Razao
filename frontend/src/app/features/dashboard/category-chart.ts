import { CategorySpending } from './dashboard.models';

/** Mais que isso vira "Outras": com muitas fatias, as cores ficam parecidas e a rosca não se lê. */
export const MAX_SLICES = 6;
export const OTHERS_COLOR = '#64748b';

/** Uma fatia da rosca (e uma linha da legenda). */
export interface SpendingSlice {
  /** Id da categoria, "uncategorized" ou "others": serve de "track" no @for. */
  key: string;
  name: string;
  icon: string;
  color: string;
  total: number;
  percentage: number;
}

/** O formato que o Chart.js espera no [data] do <p-chart>: listas paralelas (posição 0 = fatia 0). */
export interface CategoryChartData {
  labels: string[];
  datasets: { data: number[]; backgroundColor: string[] }[];
}

/**
 * Converte a lista da API em fatias. A API já manda do maior para o menor; se houver mais de
 * MAX_SLICES categorias, as maiores ficam e o resto vira uma fatia "Outras" no fim.
 */
export function toSlices(spending: CategorySpending[], maxSlices = MAX_SLICES): SpendingSlice[] {
  const slices: SpendingSlice[] = spending.map((s) => ({
    key: s.categoryId ?? 'uncategorized',
    name: s.name,
    icon: s.icon,
    color: s.color,
    total: s.total,
    percentage: s.percentage,
  }));
  if (slices.length <= maxSlices) return slices;

  const kept = slices.slice(0, maxSlices - 1);
  const rest = slices.slice(maxSlices - 1);
  const others: SpendingSlice = {
    key: 'others',
    name: 'Outras',
    icon: 'ellipsis-h',
    color: OTHERS_COLOR,
    total: rest.reduce((sum, s) => sum + s.total, 0),
    percentage: Math.round(rest.reduce((sum, s) => sum + s.percentage, 0) * 10) / 10,
  };
  return [...kept, others];
}

/**
 * Monta o [data] da rosca: um rótulo, um valor e uma cor por fatia, na mesma ordem das fatias.
 * Um único dataset (uma rosca só).
 */
export function buildCategoryChartData(slices: SpendingSlice[]): CategoryChartData {
  return {
    labels: slices.map((o) => o.name),
    datasets: [
      {
        data: slices.map((o) => o.total),
        backgroundColor: slices.map((o) => o.color),
      },
    ],
  };
}
