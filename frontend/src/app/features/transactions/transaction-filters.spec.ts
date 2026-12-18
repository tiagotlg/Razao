import { buildTransactionsQuery, TransactionFilters } from './transaction-filters';

/** Filtros "vazios" em dezembro/2026; cada teste muda só o que interessa. */
const filters = (changes: Partial<TransactionFilters> = {}): TransactionFilters => ({
  accountId: null,
  month: { year: 2026, month: 12 },
  categoryId: null,
  type: null,
  search: '',
  ...changes,
});

describe('buildTransactionsQuery', () => {
  it('sem filtros: só o período do mês e a paginação', () => {
    expect(buildTransactionsQuery(filters(), 1, 50)).toEqual({
      from: '2026-12-01',
      to: '2026-12-31',
      page: 1,
      pageSize: 50,
    });
  });

  it('filtros vazios não viram parâmetros', () => {
    const keys = Object.keys(buildTransactionsQuery(filters(), 1, 50));
    expect(keys).not.toContain('accountId');
    expect(keys).not.toContain('categoryId');
    expect(keys).not.toContain('types');
    expect(keys).not.toContain('search');
  });

  it('último dia: meses de 30 dias', () => {
    expect(buildTransactionsQuery(filters({ month: { year: 2026, month: 4 } }), 1, 50)['to']).toBe('2026-04-30');
  });

  it('último dia: fevereiro comum e bissexto', () => {
    expect(buildTransactionsQuery(filters({ month: { year: 2027, month: 2 } }), 1, 50)['to']).toBe('2027-02-28');
    expect(buildTransactionsQuery(filters({ month: { year: 2028, month: 2 } }), 1, 50)['to']).toBe('2028-02-29');
  });

  it('conta e categoria escolhidas entram', () => {
    const query = buildTransactionsQuery(filters({ accountId: 'acc-1', categoryId: 'cat-1' }), 1, 50);
    expect(query['accountId']).toBe('acc-1');
    expect(query['categoryId']).toBe('cat-1');
  });

  it('tipo vira a lista "types" da API', () => {
    expect(buildTransactionsQuery(filters({ type: 'Expense' }), 1, 50)['types']).toEqual(['Expense']);
    expect(buildTransactionsQuery(filters({ type: 'Transfer' }), 1, 50)['types']).toEqual(['TransferIn', 'TransferOut']);
  });

  it('busca vai sem espaços nas pontas; só espaços = sem busca', () => {
    expect(buildTransactionsQuery(filters({ search: '  carrefour  ' }), 1, 50)['search']).toBe('carrefour');
    expect(Object.keys(buildTransactionsQuery(filters({ search: '   ' }), 1, 50))).not.toContain('search');
  });

  it('página e tamanho passam direto', () => {
    const query = buildTransactionsQuery(filters(), 3, 20);
    expect(query['page']).toBe(3);
    expect(query['pageSize']).toBe(20);
  });
});
