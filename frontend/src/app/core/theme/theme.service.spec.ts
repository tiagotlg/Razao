import { TestBed } from '@angular/core/testing';

import { ThemeService } from './theme.service';

const html = () => document.documentElement;

/** Cria o serviço e deixa os effects rodarem (eles são assíncronos). */
function createService(): ThemeService {
  const service = TestBed.inject(ThemeService);
  TestBed.tick();
  return service;
}

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.clear();
    html().classList.remove('app-dark');
    TestBed.resetTestingModule();
  });

  it('sem nada salvo, começa no escuro e aplica a classe no <html>', () => {
    const service = createService();
    expect(service.theme()).toBe('dark');
    expect(html().classList.contains('app-dark')).toBe(true);
  });

  it('respeita o tema claro salvo', () => {
    localStorage.setItem('razao.theme', 'light');
    const service = createService();
    expect(service.theme()).toBe('light');
    expect(html().classList.contains('app-dark')).toBe(false);
  });

  it('toggle troca para claro, remove a classe e salva', () => {
    const service = createService();
    service.toggle();
    TestBed.tick();
    expect(service.theme()).toBe('light');
    expect(html().classList.contains('app-dark')).toBe(false);
    expect(localStorage.getItem('razao.theme')).toBe('light');
  });

  it('toggle duas vezes volta para escuro e salva', () => {
    const service = createService();
    service.toggle();
    TestBed.tick();
    service.toggle();
    TestBed.tick();
    expect(service.isDark()).toBe(true);
    expect(html().classList.contains('app-dark')).toBe(true);
    expect(localStorage.getItem('razao.theme')).toBe('dark');
  });
});
