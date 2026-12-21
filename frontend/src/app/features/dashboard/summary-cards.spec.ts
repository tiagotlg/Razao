import { DashboardSummary } from './dashboard.models';
import { buildSummaryCards, SummaryCard } from './summary-cards';

function summary(overrides: Partial<DashboardSummary> = {}): DashboardSummary {
  return { balance: 1000, income: 5000, expense: 430, result: 4570, ...overrides };
}

function card(cards: SummaryCard[], key: SummaryCard['key']): SummaryCard {
  const found = cards.find((c) => c.key === key);
  if (!found) throw new Error(`card ${key} não encontrado`);
  return found;
}

describe('buildSummaryCards', () => {
  it('devolve os 4 cards na ordem e com os títulos certos', () => {
    const cards = buildSummaryCards(summary());

    expect(cards.map((c) => c.key)).toEqual(['balance', 'income', 'expense', 'result']);
    expect(cards.map((c) => c.label)).toEqual(['Saldo', 'Receitas', 'Despesas', 'Resultado']);
  });

  it('saldo positivo fica na cor normal; negativo fica vermelho', () => {
    expect(card(buildSummaryCards(summary({ balance: 1000 })), 'balance')).toEqual(
      { key: 'balance', label: 'Saldo', value: 1000, tone: 'neutral' },
    );
    expect(card(buildSummaryCards(summary({ balance: -50 })), 'balance').tone).toBe('negative');
  });

  it('receitas ficam verdes quando há receita e normais quando é zero', () => {
    expect(card(buildSummaryCards(summary({ income: 5000 })), 'income')).toEqual(
      { key: 'income', label: 'Receitas', value: 5000, tone: 'positive' },
    );
    expect(card(buildSummaryCards(summary({ income: 0 })), 'income').tone).toBe('neutral');
  });

  it('despesas aparecem com sinal de menos e em vermelho', () => {
    expect(card(buildSummaryCards(summary({ expense: 430 })), 'expense')).toEqual(
      { key: 'expense', label: 'Despesas', value: -430, tone: 'negative' },
    );
  });

  it('sem despesas no mês, o card mostra zero na cor normal', () => {
    const expense = card(buildSummaryCards(summary({ expense: 0 })), 'expense');

    expect(expense.tone).toBe('neutral');
    expect(Math.abs(expense.value)).toBe(0); // aceita 0 ou -0
  });

  it('resultado segue o sinal: verde, vermelho ou normal', () => {
    expect(card(buildSummaryCards(summary({ result: 4570 })), 'result').tone).toBe('positive');
    expect(card(buildSummaryCards(summary({ result: -200 })), 'result')).toEqual(
      { key: 'result', label: 'Resultado', value: -200, tone: 'negative' },
    );
    expect(card(buildSummaryCards(summary({ result: 0 })), 'result').tone).toBe('neutral');
  });
});
