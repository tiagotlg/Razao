import { Account } from '../../features/accounts/account.models';
import { ALL_ACCOUNTS_OPTION, buildAccountGroups } from './account-options';

function account(name: string, isArchived = false): Account {
  return {
    id: `id-${name}`,
    name,
    type: 'Checking',
    institution: null,
    currency: 'BRL',
    initialBalance: 0,
    currentBalance: 0,
    color: `#${name.length}00`,
    isArchived,
  };
}

describe('buildAccountGroups', () => {
  it('sem contas: só "Visão geral" com "Todas as contas"', () => {
    expect(buildAccountGroups([])).toEqual([{ label: 'Visão geral', items: [ALL_ACCOUNTS_OPTION] }]);
  });

  it('separa ativas e arquivadas, com as arquivadas no fim', () => {
    const groups = buildAccountGroups([account('Antiga', true), account('Itaú'), account('Nubank')]);

    expect(groups.map((g) => g.label)).toEqual(['Visão geral', 'Contas', 'Arquivadas']);
    expect(groups[1].items.map((o) => o.label)).toEqual(['Itaú', 'Nubank']);
    expect(groups[2].items.map((o) => o.label)).toEqual(['Antiga']);
  });

  it('sem arquivadas: não mostra o grupo "Arquivadas"', () => {
    const groups = buildAccountGroups([account('Nubank')]);

    expect(groups.map((g) => g.label)).toEqual(['Visão geral', 'Contas']);
  });

  it('só arquivadas: não mostra o grupo "Contas"', () => {
    const groups = buildAccountGroups([account('Antiga', true)]);

    expect(groups.map((g) => g.label)).toEqual(['Visão geral', 'Arquivadas']);
  });

  it('cada opção leva id, nome e cor da conta', () => {
    const [, contas] = buildAccountGroups([account('Nubank')]);

    expect(contas.items[0]).toEqual({ label: 'Nubank', value: 'id-Nubank', color: '#600' });
  });
});
