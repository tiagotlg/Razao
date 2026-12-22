import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { lastValue } from './last-value';

/** Imita um httpResource: value() é undefined enquanto carrega. */
function fakeResource<T>() {
  const current = signal<T | undefined>(undefined);
  return {
    current,
    hasValue: () => current() !== undefined,
    value: () => current(),
  };
}

describe('lastValue', () => {
  it('é undefined antes da primeira resposta', () => {
    const resource = fakeResource<number>();
    const last = TestBed.runInInjectionContext(() => lastValue(resource));

    expect(last()).toBeUndefined();
  });

  it('mantém o valor antigo enquanto o novo carrega', () => {
    const resource = fakeResource<string>();
    const last = TestBed.runInInjectionContext(() => lastValue(resource));

    resource.current.set('novembro');
    expect(last()).toBe('novembro');

    resource.current.set(undefined); // trocou de mês: carregando
    expect(last()).toBe('novembro');

    resource.current.set('dezembro');
    expect(last()).toBe('dezembro');
  });
});
