import { DOCUMENT } from '@angular/common';
import { computed, effect, inject, Injectable, signal } from '@angular/core';

export type Theme = 'dark' | 'light';

const STORAGE_KEY = 'razao.theme';
/** Classe que o PrimeNG (darkModeSelector) e o Tailwind (@custom-variant dark) observam no <html>. */
const DARK_CLASS = 'app-dark';

/**
 * Tema claro/escuro. O signal é a fonte da verdade; o effect reflete o valor
 * no "mundo de fora" (classe no <html> e localStorage) sempre que ele muda.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);

  readonly theme = signal<Theme>(readStoredTheme());
  readonly isDark = computed(() => this.theme() === 'dark');

  constructor() {
    effect(() => {
      this.document.documentElement.classList.toggle(DARK_CLASS, this.isDark())
      localStorage.setItem(STORAGE_KEY, this.theme())
    });
  }
  toggle(): void {
    this.theme.update((atual) => atual === 'dark' ? 'light' : 'dark')
  }
}

/** Sem nada salvo (ou valor estranho), o padrão é escuro. */
function readStoredTheme(): Theme {
  return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark';
}
