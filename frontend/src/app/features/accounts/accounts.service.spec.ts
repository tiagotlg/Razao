import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { AuthService } from '../../core/auth/auth.service';
import { DataChangesService } from '../../core/data-changes.service';
import { AccountInput } from './account.models';
import { AccountsService } from './accounts.service';

const URL = '/api/accounts?includeArchived=true';

describe('AccountsService', () => {
  let service: AccountsService;
  let changes: DataChangesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { isAuthenticated: signal(true) } },
      ],
    });
    service = TestBed.inject(AccountsService);
    changes = TestBed.inject(DataChangesService);
    http = TestBed.inject(HttpTestingController);
    TestBed.tick();
    http.expectOne(URL).flush([]); // primeira carga
  });

  afterEach(() => http.verify());

  it('busca de novo quando algum dado muda (ex.: um lançamento mexeu no saldo)', () => {
    changes.notify();
    TestBed.tick();

    http.expectOne(URL).flush([]);
  });

  it('avisa as outras telas depois de editar uma conta', () => {
    const before = changes.version();

    service.update('id-1', {} as AccountInput).subscribe();
    http.expectOne({ method: 'PUT', url: '/api/accounts/id-1' }).flush(null);

    expect(changes.version()).toBe(before + 1);
  });
});
