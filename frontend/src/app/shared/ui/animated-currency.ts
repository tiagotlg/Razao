import { Component, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';

import { prefersReducedMotion } from './motion';

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const DURATION_MS = 400; // = --razao-duration-slow

/** Começa rápido e desacelera no fim (o número "assenta" no valor). */
function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Valor em R$ que "conta" do número antigo até o novo quando muda.
 * <app-animated-currency [value]="saldo" />
 * Na primeira vez aparece direto (sem contar do zero a cada F5). Com "reduzir movimento", sempre direto.
 * Tem a classe "money": some junto com os outros valores no "ocultar valores".
 */
@Component({
  selector: 'app-animated-currency',
  template: `{{ text() }}`,
  host: { class: 'money tabular-nums' },
})
export class AnimatedCurrency {
  readonly value = input.required<number>();

  protected readonly text = signal('');
  private shown: number | null = null;
  private frame = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.frame));
    effect(() => {
      const target = this.value();
      untracked(() => this.animateTo(target));
    });
  }

  private animateTo(target: number): void {
    cancelAnimationFrame(this.frame);
    const from = this.shown;
    if (from === null || from === target || prefersReducedMotion()) {
      this.show(target);
      return;
    }

    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION_MS);
      this.show(from + (target - from) * easeOutCubic(t));
      if (t < 1) this.frame = requestAnimationFrame(step);
      else this.show(target); // termina exatamente no valor certo, sem resto de arredondamento
    };
    this.frame = requestAnimationFrame(step);
  }

  private show(value: number): void {
    this.shown = value;
    this.text.set(BRL.format(value));
  }
}
