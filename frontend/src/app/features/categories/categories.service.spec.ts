import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { AuthService } from '../../core/auth/auth.service';
import { DataChangesService } from '../../core/data-changes.service';
import { CategoryInput, CategoryUpdateInput } from './category.models';
import { CategoriesService } from './categories.service';

const URL = '/api/categories';

describe('CategoriesService', () => {
  let service: CategoriesService;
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
    service = TestBed.inject(CategoriesService);
    changes = TestBed.inject(DataChangesService);
    http = TestBed.inject(HttpTestingController);
    TestBed.tick();
    http.expectOne(URL).flush([]); // primeira carga
  });

  afterEach(() => http.verify());

  it('busca de novo quando algum dado muda (ex.: o primeiro lançamento trava o nome da categoria)', () => {
    changes.notify();
    TestBed.tick();

    http.expectOne(URL).flush([]);
  });

  it('avisa as outras telas depois de criar, editar e excluir', () => {
    const before = changes.version();

    service.create({} as CategoryInput).subscribe();
    http.expectOne({ method: 'POST', url: URL }).flush({ id: 'nova' });
    service.update('id-1', {} as CategoryUpdateInput).subscribe();
    http.expectOne({ method: 'PUT', url: `${URL}/id-1` }).flush(null);
    service.delete('id-1').subscribe();
    http.expectOne({ method: 'DELETE', url: `${URL}/id-1` }).flush(null);

    expect(changes.version()).toBe(before + 3);
  });
});
