import { HttpErrorResponse } from '@angular/common/http';

import { apiErrorMessage } from './api-error';

describe('apiErrorMessage', () => {
  it('usa o "detail" do ProblemDetails da API', () => {
    const error = new HttpErrorResponse({
      status: 409,
      error: { status: 409, title: 'Conflict', detail: 'Só é possível excluir uma conta arquivada com saldo zero.' },
    });

    expect(apiErrorMessage(error)).toBe('Só é possível excluir uma conta arquivada com saldo zero.');
  });

  it('avisa quando a API não responde (status 0)', () => {
    const error = new HttpErrorResponse({ status: 0 });

    expect(apiErrorMessage(error)).toBe('Não foi possível falar com a API. Ela está rodando?');
  });

  it('usa a mensagem padrão quando não há "detail"', () => {
    const error = new HttpErrorResponse({ status: 500, error: 'Internal Server Error' });

    expect(apiErrorMessage(error, 'Não foi possível salvar.')).toBe('Não foi possível salvar.');
  });

  it('usa a mensagem padrão para erros que não são HTTP', () => {
    expect(apiErrorMessage(new Error('boom'))).toBe('Algo deu errado. Tente novamente.');
  });
});
