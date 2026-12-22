import { pushRecent, splitByRecent } from './recent-categories';

describe('pushRecent', () => {
  it('põe a categoria usada no começo', () => {
    expect(pushRecent(['a', 'b'], 'c')).toEqual(['c', 'a', 'b']);
  });

  it('não repete: usar de novo só move para o começo', () => {
    expect(pushRecent(['a', 'b', 'c'], 'c')).toEqual(['c', 'a', 'b']);
  });

  it('guarda no máximo o limite', () => {
    expect(pushRecent(['a', 'b', 'c'], 'd', 3)).toEqual(['d', 'a', 'b']);
  });
});

describe('splitByRecent', () => {
  const options = [{ id: 'mercado' }, { id: 'aluguel' }, { id: 'farmacia' }, { id: 'lazer' }];

  it('separa as recentes (na ordem de uso) das outras (na ordem normal)', () => {
    const { recent, others } = splitByRecent(options, ['farmacia', 'mercado']);

    expect(recent.map((o) => o.id)).toEqual(['farmacia', 'mercado']);
    expect(others.map((o) => o.id)).toEqual(['aluguel', 'lazer']);
  });

  it('ignora recentes que não estão nas opções (excluída ou do outro tipo)', () => {
    const { recent, others } = splitByRecent(options, ['salario', 'lazer']);

    expect(recent.map((o) => o.id)).toEqual(['lazer']);
    expect(others).toHaveLength(3);
  });

  it('sem recentes, tudo fica em "outras"', () => {
    expect(splitByRecent(options, []).recent).toEqual([]);
    expect(splitByRecent(options, []).others).toEqual(options);
  });
});
