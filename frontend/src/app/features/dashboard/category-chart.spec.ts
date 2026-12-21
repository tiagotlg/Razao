import { buildCategoryChartData, MAX_SLICES, OTHERS_COLOR, SpendingSlice, toSlices } from './category-chart';
import { CategorySpending } from './dashboard.models';

function spending(name: string, total: number, percentage: number, color = '#22c55e'): CategorySpending {
  return { categoryId: `id-${name}`, name, icon: 'tag', color, total, percentage };
}

function slice(name: string, total: number, color: string): SpendingSlice {
  return { key: name, name, icon: 'tag', color, total, percentage: 0 };
}

describe('toSlices', () => {
  it('mantém a lista como está quando cabe na rosca', () => {
    const slices = toSlices([spending('Mercado', 300, 75), spending('Farmácia', 100, 25)]);

    expect(slices.map((s) => s.name)).toEqual(['Mercado', 'Farmácia']);
    expect(slices[0].key).toBe('id-Mercado');
  });

  it('"Sem categoria" (categoryId null) ganha a chave "uncategorized"', () => {
    const [s] = toSlices([{ ...spending('Sem categoria', 80, 100), categoryId: null }]);

    expect(s.key).toBe('uncategorized');
  });

  it('junta o que passa do limite numa fatia "Outras" no fim', () => {
    const many = [
      spending('A', 400, 40), spending('B', 200, 20), spending('C', 150, 15), spending('D', 100, 10),
      spending('E', 60, 6), spending('F', 50, 5), spending('G', 40, 4),
    ];

    const slices = toSlices(many);

    expect(slices).toHaveLength(MAX_SLICES);
    expect(slices.map((s) => s.name)).toEqual(['A', 'B', 'C', 'D', 'E', 'Outras']);
    expect(slices.at(-1)).toEqual(
      { key: 'others', name: 'Outras', icon: 'ellipsis-h', color: OTHERS_COLOR, total: 90, percentage: 9 },
    );
  });
});

describe('buildCategoryChartData', () => {
  const slices = [slice('Mercado', 300, '#22c55e'), slice('Farmácia', 80, '#ef4444'), slice('Saque', 50, '#f59e0b')];

  it('um rótulo por fatia, na mesma ordem', () => {
    expect(buildCategoryChartData(slices).labels).toEqual(['Mercado', 'Farmácia', 'Saque']);
  });

  it('um único dataset, com os valores na mesma ordem dos rótulos', () => {
    const { datasets } = buildCategoryChartData(slices);

    expect(datasets).toHaveLength(1);
    expect(datasets[0].data).toEqual([300, 80, 50]);
  });

  it('cada fatia com a cor da sua categoria', () => {
    expect(buildCategoryChartData(slices).datasets[0].backgroundColor).toEqual(['#22c55e', '#ef4444', '#f59e0b']);
  });

  it('sem fatias, devolve listas vazias (e não quebra)', () => {
    expect(buildCategoryChartData([])).toEqual({ labels: [], datasets: [{ data: [], backgroundColor: [] }] });
  });
});
