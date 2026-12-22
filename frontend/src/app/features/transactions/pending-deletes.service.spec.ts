import { TestBed } from '@angular/core/testing';
import { MessageService } from 'primeng/api';
import { Subject } from 'rxjs';

import { PendingDeletesService, UNDO_TOAST_KEY } from './pending-deletes.service';
import { Transaction } from './transaction.models';
import { TransactionsService } from './transactions.service';

function transaction(id: string, transferGroupId: string | null = null): Transaction {
  return {
    id,
    accountId: 'conta',
    accountName: 'Nubank',
    categoryId: null,
    categoryName: null,
    categoryIcon: null,
    categoryColor: null,
    type: transferGroupId ? 'TransferOut' : 'Expense',
    amount: 10,
    signedAmount: -10,
    date: '2026-12-20',
    description: `Lançamento ${id}`,
    notes: null,
    transferGroupId,
  };
}

describe('PendingDeletesService', () => {
  let service: PendingDeletesService;
  let messages: MessageService;
  let deleteCalls: string[];
  let deleteResult: Subject<void>;

  beforeEach(() => {
    deleteCalls = [];
    deleteResult = new Subject<void>();
    TestBed.configureTestingModule({
      providers: [
        MessageService,
        {
          provide: TransactionsService,
          useValue: {
            delete: (id: string) => {
              deleteCalls.push(id);
              return deleteResult;
            },
          },
        },
      ],
    });
    service = TestBed.inject(PendingDeletesService);
    messages = TestBed.inject(MessageService);
  });

  it('esconde na hora, mostra o toast com Desfazer e ainda não chama a API', () => {
    const added: unknown[] = [];
    messages.messageObserver.subscribe((m) => added.push(m));

    service.schedule(transaction('a'));

    expect(service.isHidden(transaction('a'))).toBe(true);
    expect(deleteCalls).toEqual([]);
    expect(added).toEqual([expect.objectContaining({ key: UNDO_TOAST_KEY, data: { pendingId: 'a' } })]);
  });

  it('Desfazer: a linha volta e nada vai para a API, nem depois', () => {
    service.schedule(transaction('a'));
    service.undo('a');
    service.commit('a'); // o toast fechando depois do Desfazer

    expect(service.isHidden(transaction('a'))).toBe(false);
    expect(deleteCalls).toEqual([]);
  });

  it('toast fechou: exclui de verdade, uma vez só, e continua escondido', () => {
    service.schedule(transaction('a'));
    service.commit('a');
    service.commit('a');
    deleteResult.next();

    expect(deleteCalls).toEqual(['a']);
    expect(service.isHidden(transaction('a'))).toBe(true);
  });

  it('transferência: esconder uma perna esconde as duas', () => {
    service.schedule(transaction('saida', 'grupo'));

    expect(service.isHidden(transaction('entrada', 'grupo'))).toBe(true);
    expect(service.isHidden(transaction('outro'))).toBe(false);
  });

  it('se a API recusar, a linha volta', () => {
    service.schedule(transaction('a'));
    service.commit('a');
    deleteResult.error(new Error('falhou'));

    expect(service.isHidden(transaction('a'))).toBe(false);
  });

  it('flush exclui agora tudo o que estava esperando', () => {
    service.schedule(transaction('a'));
    service.schedule(transaction('b'));
    service.flush();

    expect(deleteCalls).toEqual(['a', 'b']);
  });
});
