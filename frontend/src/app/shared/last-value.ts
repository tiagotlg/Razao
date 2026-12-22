import { linkedSignal, Signal } from '@angular/core';

/** O pedaço de um httpResource/resource que interessa aqui. */
export interface ValueSource<T> {
  hasValue(): boolean;
  value(): T | undefined;
}

/**
 * O último valor que chegou, mesmo enquanto o próximo carrega.
 * Por quê: quando a requisição de um httpResource muda (outro mês, outra conta, ou o "version" depois
 * de criar um lançamento), o value() volta a undefined até a resposta chegar, e a tela "pisca".
 * Com isto, os dados antigos ficam na tela (a página pode esmaecê-los) até os novos chegarem.
 * Só fica undefined antes da primeira resposta.
 */
export function lastValue<T>(source: ValueSource<T>): Signal<T | undefined> {
  return linkedSignal<T | undefined, T | undefined>({
    source: () => (source.hasValue() ? source.value() : undefined),
    computation: (value, previous) => value ?? previous?.value,
  });
}
