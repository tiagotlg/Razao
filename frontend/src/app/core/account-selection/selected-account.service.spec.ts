import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { Account } from '../../features/accounts/account.models';
import { AccountsService } from '../../features/accounts/accounts.service';
import { AuthService } from '../auth/auth.service';
import { SelectedAccountService } from './selected-account.service';

const STORAGE_KEY = 'razao.selectedAccount';
const nubank = { id: 'id-nubank', name: 'Nubank' } as Account;

describe('SelectedAccountService', () => {
  // Dublês: controlamos à mão se está logado e o que a "API" devolveu.
  const isAuthenticated = signal(true);
  const accounts = signal<Account[] | undefined>([nubank]);
  const fakeAccounts = {
    list: { hasValue: () => accounts() !== undefined, value: () => accounts()! },
  };

  function create(): SelectedAccountService {
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { isAuthenticated } },
        { provide: AccountsService, useValue: fakeAccounts },
      ],
    });
    const service = TestBed.inject(SelectedAccountService);
    TestBed.tick();
    return service;
  }

  beforeEach(() => {
    localStorage.clear();
    isAuthenticated.set(true);
    accounts.set([nubank]);
    TestBed.resetTestingModule();
  });

  it('começa em "Todas" (null) quando não há nada salvo', () => {
    expect(create().selectedId()).toBeNull();
  });

  it('lembra a conta salva', () => {
    localStorage.setItem(STORAGE_KEY, nubank.id);

    const service = create();

    expect(service.selectedId()).toBe(nubank.id);
    expect(service.selectedAccount()?.name).toBe('Nubank');
  });

  it('salva a escolha e apaga ao voltar para "Todas"', () => {
    const service = create();

    service.select(nubank.id);
    TestBed.tick();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(nubank.id);

    service.select(null);
    TestBed.tick();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('conta salva que não existe mais volta para "Todas"', () => {
    localStorage.setItem(STORAGE_KEY, 'id-excluida');

    const service = create();

    expect(service.selectedId()).toBeNull();
  });

  it('não descarta a escolha enquanto as contas ainda carregam', () => {
    localStorage.setItem(STORAGE_KEY, nubank.id);
    accounts.set(undefined);

    const service = create();

    expect(service.selectedId()).toBe(nubank.id);
  });

  it('ao sair do app, esquece a escolha', () => {
    localStorage.setItem(STORAGE_KEY, nubank.id);
    const service = create();

    isAuthenticated.set(false);
    TestBed.tick();

    expect(service.selectedId()).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});
