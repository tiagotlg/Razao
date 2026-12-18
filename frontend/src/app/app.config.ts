import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import localePt from '@angular/common/locales/pt';
import {
  ApplicationConfig,
  DEFAULT_CURRENCY_CODE,
  LOCALE_ID,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import Aura from '@primeuix/themes/aura';
import { ConfirmationService, MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';

import { routes } from './app.routes';
import { PRIMEUI_LICENSE } from './primeui-license';
import { authInterceptor } from './core/auth/auth.interceptor';
import { ThemeService } from './core/theme/theme.service';

// Datas, números e moeda no formato brasileiro: 11/12/2026 e R$ 1.234,56
registerLocaleData(localePt);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Cria o ThemeService na inicialização: o tema vale também na tela de login (que fica fora do shell)
    provideAppInitializer(() => {
      inject(ThemeService);
    }),
    // withComponentInputBinding: parâmetros da URL (?returnUrl=...) chegam como input() no componente
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    { provide: DEFAULT_CURRENCY_CODE, useValue: 'BRL' },
    // Toasts e confirmações do app inteiro (o <p-toast> e o <p-confirmdialog> ficam no shell)
    MessageService,
    ConfirmationService,
    providePrimeNG({
      // Chave da licença: fica em primeui-license.ts, fora do git
      license: PRIMEUI_LICENSE || undefined,
      theme: {
        preset: Aura,
        options: {
          // Modo escuro liga quando o <html> tem a classe "app-dark" (controlada pelo ThemeService)
          darkModeSelector: '.app-dark',
          // Os estilos do PrimeNG entram na camada "primeng" declarada no styles.css
          cssLayer: { name: 'primeng', order: 'theme, base, primeng, components, utilities' },
        },
      },
    }),
  ],
};
