import { addMonths, currentMonth, dateToIso, isoToDate, isSameMonth, monthLabel, monthSlideClass, toIsoDate } from './month';

describe('month', () => {
  it('currentMonth usa mês de 1 a 12', () => {
    expect(currentMonth(new Date(2026, 0, 15))).toEqual({ year: 2026, month: 1 });
    expect(currentMonth(new Date(2026, 11, 31))).toEqual({ year: 2026, month: 12 });
  });

  it('addMonths vira o ano para frente e para trás', () => {
    expect(addMonths({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(addMonths({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
    expect(addMonths({ year: 2026, month: 6 }, -18)).toEqual({ year: 2024, month: 12 });
  });

  it('isSameMonth compara ano e mês', () => {
    expect(isSameMonth({ year: 2026, month: 12 }, { year: 2026, month: 12 })).toBe(true);
    expect(isSameMonth({ year: 2026, month: 12 }, { year: 2025, month: 12 })).toBe(false);
  });

  it('monthLabel escreve o mês em português, com maiúscula', () => {
    expect(monthLabel({ year: 2026, month: 3 })).toBe('Março de 2026');
  });

  it('toIsoDate completa com zeros', () => {
    expect(toIsoDate(2026, 2, 5)).toBe('2026-02-05');
  });

  it('dateToIso e isoToDate usam o dia local, ida e volta', () => {
    const date = isoToDate('2026-12-05');
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(11);
    expect(date.getDate()).toBe(5);
    expect(dateToIso(date)).toBe('2026-12-05');
    expect(dateToIso(new Date(2026, 0, 1, 23, 59))).toBe('2026-01-01');
  });
});

describe('monthSlideClass', () => {
  it('mês seguinte entra pela direita, inclusive virando o ano', () => {
    expect(monthSlideClass({ year: 2026, month: 11 }, { year: 2026, month: 12 })).toBe('razao-slide-next');
    expect(monthSlideClass({ year: 2026, month: 12 }, { year: 2027, month: 1 })).toBe('razao-slide-next');
  });

  it('mês anterior entra pela esquerda', () => {
    expect(monthSlideClass({ year: 2027, month: 1 }, { year: 2026, month: 12 })).toBe('razao-slide-prev');
  });

  it('mesmo mês (trocou a conta) só aparece', () => {
    expect(monthSlideClass({ year: 2026, month: 12 }, { year: 2026, month: 12 })).toBe('razao-fade-in');
  });
});
