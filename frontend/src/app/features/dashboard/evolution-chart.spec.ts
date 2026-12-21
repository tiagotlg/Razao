import { MonthlyEvolution } from './dashboard.models';
import { buildEvolutionChartData, EvolutionColors } from './evolution-chart';

const COLORS: EvolutionColors = { income: '#10b981', expense: '#ef4444' };

function month(year: number, m: number, income: number, expense: number): MonthlyEvolution {
  return { year, month: m, income, expense, result: income - expense };
}

describe('buildEvolutionChartData', () => {
  const months = [month(2026, 10, 1000, 200), month(2026, 11, 0, 0), month(2026, 12, 5000, 430)];

  it('rótulos no formato "abr/26", na ordem dos meses', () => {
    expect(buildEvolutionChartData(months, COLORS).labels).toEqual(['out/26', 'nov/26', 'dez/26']);
  });

  it('janeiro é a primeira abreviação e o ano fica com 2 dígitos', () => {
    const { labels } = buildEvolutionChartData([month(2025, 1, 10, 5), month(2030, 7, 10, 5)], COLORS);

    expect(labels).toEqual(['jan/25', 'jul/30']);
  });

  it('duas séries, Receitas e depois Despesas', () => {
    const { datasets } = buildEvolutionChartData(months, COLORS);

    expect(datasets.map((d) => d.label)).toEqual(['Receitas', 'Despesas']);
  });

  it('cada série com os valores do mês, na mesma ordem dos rótulos (mês vazio = 0)', () => {
    const { datasets } = buildEvolutionChartData(months, COLORS);

    expect(datasets[0].data).toEqual([1000, 0, 5000]);
    expect(datasets[1].data).toEqual([200, 0, 430]);
  });

  it('cada série com a sua cor', () => {
    const { datasets } = buildEvolutionChartData(months, COLORS);

    expect(datasets[0].backgroundColor).toBe('#10b981');
    expect(datasets[1].backgroundColor).toBe('#ef4444');
  });

  it('sem meses, as listas ficam vazias (e não quebra)', () => {
    expect(buildEvolutionChartData([], COLORS)).toEqual({
      labels: [],
      datasets: [
        { label: 'Receitas', data: [], backgroundColor: '#10b981' },
        { label: 'Despesas', data: [], backgroundColor: '#ef4444' },
      ],
    });
  });
});
