import { DOCUMENT } from '@angular/common';
import { effect, inject, Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'razao.hideValues';
/** Com esta classe no <html>, todo elemento com a classe "money" fica borrado (styles/motion.css). */
export const HIDE_VALUES_CLASS = 'razao-hide-values';
/** Durante a revelação: a máscara passa revelando os valores. */
export const REVEALING_CLASS = 'razao-revealing';
const REVEAL_MS = 450; // um pouco mais que --razao-duration-slow

/**
 * "Ocultar valores" (o olho da topbar), como nos apps de banco.
 * Mesmo padrão do ThemeService: o signal é a verdade; o effect reflete no <html> e no localStorage.
 * Proteção só visual (contra quem olha a tela): leitor de tela e copiar/colar ainda veem o valor.
 */
@Injectable({ providedIn: 'root' })
export class HideValuesService {
  private readonly document = inject(DOCUMENT);

  readonly hidden = signal(localStorage.getItem(STORAGE_KEY) === 'true');

  private revealTimer: ReturnType<typeof setTimeout> | undefined;
  private initialized = false;

  constructor() {
    effect(() => {
      const hidden = this.hidden();
      const root = this.document.documentElement;
      // Mostrou de novo (e não é só a página abrindo): roda a revelação com máscara
      if (!hidden && this.initialized && root.classList.contains(HIDE_VALUES_CLASS)) this.playReveal(root);
      root.classList.toggle(HIDE_VALUES_CLASS, hidden);
      localStorage.setItem(STORAGE_KEY, String(hidden));
      this.initialized = true;
    });
  }

  toggle(): void {
    this.hidden.update((hidden) => !hidden);
  }

  private playReveal(root: HTMLElement): void {
    clearTimeout(this.revealTimer);
    root.classList.add(REVEALING_CLASS);
    this.revealTimer = setTimeout(() => root.classList.remove(REVEALING_CLASS), REVEAL_MS);
  }
}
