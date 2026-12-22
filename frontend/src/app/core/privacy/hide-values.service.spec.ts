import { TestBed } from '@angular/core/testing';

import { HIDE_VALUES_CLASS, HideValuesService, REVEALING_CLASS } from './hide-values.service';

describe('HideValuesService', () => {
  const root = document.documentElement;

  beforeEach(() => {
    localStorage.clear();
    root.classList.remove(HIDE_VALUES_CLASS, REVEALING_CLASS);
  });

  afterEach(() => {
    localStorage.clear();
    root.classList.remove(HIDE_VALUES_CLASS, REVEALING_CLASS);
  });

  it('começa mostrando os valores quando nada foi salvo', () => {
    const service = TestBed.inject(HideValuesService);
    TestBed.tick();

    expect(service.hidden()).toBe(false);
    expect(root.classList.contains(HIDE_VALUES_CLASS)).toBe(false);
  });

  it('ao ocultar, põe a classe no <html> e lembra a escolha', () => {
    const service = TestBed.inject(HideValuesService);
    service.toggle();
    TestBed.tick();

    expect(root.classList.contains(HIDE_VALUES_CLASS)).toBe(true);
    expect(localStorage.getItem('razao.hideValues')).toBe('true');
  });

  it('abre já oculto se a escolha salva foi ocultar, sem rodar a revelação', () => {
    localStorage.setItem('razao.hideValues', 'true');
    const service = TestBed.inject(HideValuesService);
    TestBed.tick();

    expect(service.hidden()).toBe(true);
    expect(root.classList.contains(HIDE_VALUES_CLASS)).toBe(true);
    expect(root.classList.contains(REVEALING_CLASS)).toBe(false);
  });

  it('ao mostrar de novo, tira a classe e roda a revelação com máscara', () => {
    localStorage.setItem('razao.hideValues', 'true');
    const service = TestBed.inject(HideValuesService);
    TestBed.tick();

    service.toggle();
    TestBed.tick();

    expect(root.classList.contains(HIDE_VALUES_CLASS)).toBe(false);
    expect(root.classList.contains(REVEALING_CLASS)).toBe(true);
  });
});
