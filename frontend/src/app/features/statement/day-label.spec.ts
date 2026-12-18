import { dayLabel } from './day-label';

/** Quinta-feira, 17 de dezembro de 2026, no meio da tarde. */
const TODAY = new Date(2026, 11, 17, 15, 30);

describe('dayLabel', () => {
  it('hoje e ontem', () => {
    expect(dayLabel('2026-12-17', TODAY)).toBe('Hoje');
    expect(dayLabel('2026-12-16', TODAY)).toBe('Ontem');
  });

  it('outros dias do mesmo ano: dia da semana com maiúscula, dia e mês', () => {
    expect(dayLabel('2026-12-15', TODAY)).toBe('Terça-feira, 15 de dezembro');
    expect(dayLabel('2026-11-30', TODAY)).toBe('Segunda-feira, 30 de novembro');
  });

  it('"Ontem" funciona na virada do mês', () => {
    expect(dayLabel('2026-11-30', new Date(2026, 11, 1, 9, 0))).toBe('Ontem');
  });

  it('"Ontem" funciona na virada do ano', () => {
    expect(dayLabel('2026-12-31', new Date(2027, 0, 1, 0, 5))).toBe('Ontem');
  });

  it('dias de outro ano mostram o ano', () => {
    expect(dayLabel('2025-12-31', TODAY)).toBe('Quarta-feira, 31 de dezembro de 2025');
  });

  it('a hora de "hoje" não importa (meia-noite e fim do dia)', () => {
    expect(dayLabel('2026-12-17', new Date(2026, 11, 17, 0, 0))).toBe('Hoje');
    expect(dayLabel('2026-12-17', new Date(2026, 11, 17, 23, 59))).toBe('Hoje');
  });
});
