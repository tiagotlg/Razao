/**
 * Um mês do calendário, sem dia nem hora. month vai de 1 (janeiro) a 12 (dezembro),
 * como as pessoas falam, e não de 0 a 11 como o Date do JavaScript.
 * Usado pela navegação ◀ ▶ de Lançamentos e do Extrato.
 */
export interface YearMonth {
  readonly year: number;
  readonly month: number;
}

/** O mês de hoje (ou da data passada, nos testes). */
export function currentMonth(today: Date = new Date()): YearMonth {
  return { year: today.getFullYear(), month: today.getMonth() + 1 };
}

/** Avança (delta > 0) ou volta (delta < 0) meses, virando o ano quando precisa. */
export function addMonths(value: YearMonth, delta: number): YearMonth {
  const index = value.year * 12 + (value.month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function isSameMonth(a: YearMonth, b: YearMonth): boolean {
  return a.year === b.year && a.month === b.month;
}

/**
 * Animação da troca de conteúdo: o mês seguinte entra pela direita, o anterior pela esquerda
 * (a direção mostra se você foi para frente ou para trás no tempo). Mesmo mês (ex.: trocou a conta): só aparece.
 */
export function monthSlideClass(previous: YearMonth, next: YearMonth): string {
  const delta = next.year * 12 + next.month - (previous.year * 12 + previous.month);
  if (delta > 0) return 'razao-slide-next';
  if (delta < 0) return 'razao-slide-prev';
  return 'razao-fade-in';
}

const MONTH_FORMAT = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });

/** "Dezembro de 2026". */
export function monthLabel(value: YearMonth): string {
  const text = MONTH_FORMAT.format(new Date(value.year, value.month - 1, 1));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Data no formato que a API espera (DateOnly): "2026-12-05". */
export function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Date (do DatePicker) → "2026-12-05", usando o dia local (sem fuso). */
export function dateToIso(date: Date): string {
  return toIsoDate(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

/** "2026-12-05" → Date à meia-noite local (new Date("2026-12-05") seria meia-noite UTC, e no Brasil viraria dia 4). */
export function isoToDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}
