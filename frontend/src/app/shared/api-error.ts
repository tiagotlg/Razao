import { HttpErrorResponse } from '@angular/common/http';

/**
 * Transforma um erro de chamada HTTP numa mensagem para mostrar ao usuário.
 * A API devolve erros como ProblemDetails: { status, title, detail, code } (ResultExtensions.ToProblem no backend).
 * O "detail" já vem em português, escrito pelo validador ou pela regra de negócio.
 */
export function apiErrorMessage(error: unknown, fallback = 'Algo deu errado. Tente novamente.'): string {
  if (error instanceof HttpErrorResponse) {
    const detail = error.error?.detail;
    if (typeof detail === 'string' && detail.trim().length > 0) {
      return detail;
    }
    if (error.status === 0) {
      return 'Não foi possível falar com a API. Ela está rodando?';
    }
  }
  return fallback;
}
