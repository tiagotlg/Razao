import { effect, signal, Signal } from '@angular/core';

/**
 * Fica true só depois que a condição está true há "ms" milissegundos; volta a false na hora.
 * Uso: mostrar o skeleton só se o carregamento demorar (resposta rápida não pisca nada).
 * Precisa ser chamada num contexto de injeção (ex.: inicializando um campo do componente).
 */
export function delayedTrue(condition: () => boolean, ms = 150): Signal<boolean> {
  const result = signal(false);
  effect((onCleanup) => {
    if (!condition()) {
      result.set(false);
      return;
    }
    const timer = setTimeout(() => result.set(true), ms);
    onCleanup(() => clearTimeout(timer));
  });
  return result.asReadonly();
}
