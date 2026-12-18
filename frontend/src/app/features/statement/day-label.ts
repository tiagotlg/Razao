import { dateToIso, isoToDate } from '../../shared/month';

/**
 * Título de um dia do Extrato:
 * - "Hoje" e "Ontem" quando for o caso;
 * - senão, "Terça-feira, 15 de dezembro";
 * - de outro ano, com o ano: "Quarta-feira, 31 de dezembro de 2025".
 * @param isoDate dia no formato da API ("2026-12-15")
 * @param today hoje (parâmetro para os testes poderem fixar a data)
 */
export function dayLabel(isoDate: string, today: Date = new Date()): string {
  if (isoDate === dateToIso(today)) return 'Hoje';

  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (isoDate === dateToIso(yesterday)) return 'Ontem';

  const date = isoToDate(isoDate);
  const sameYear = date.getFullYear() === today.getFullYear();
  const text = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: sameYear ? undefined : 'numeric',
  }).format(date);

  return text.charAt(0).toUpperCase() + text.slice(1);
}
