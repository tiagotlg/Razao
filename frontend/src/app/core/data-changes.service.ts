import { Injectable, signal } from '@angular/core';

/**
 * Um aviso só para o app inteiro: "algum dado mudou".
 * Contas, categorias e lançamentos chamam notify() depois de criar, editar ou excluir.
 * Toda tela que lê version() dentro de um httpResource busca de novo sozinha.
 *
 * Mais simples que cada serviço conhecer os outros: quem muda algo não precisa saber quem mostra.
 * O custo é buscar de novo telas que talvez nem precisassem, mas só as que estão abertas,
 * e só depois de uma alteração.
 */
@Injectable({ providedIn: 'root' })
export class DataChangesService {
  private readonly counter = signal(0);

  readonly version = this.counter.asReadonly();

  notify(): void {
    this.counter.update((v) => v + 1);
  }
}
