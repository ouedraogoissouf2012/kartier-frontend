import { disponiblesDabord } from './disponibilite';

describe('Services publiés — disponibles d’abord', () => {
  const service = (id: string, disponible: boolean) => ({ id, disponible });

  it('place les services disponibles avant les indisponibles, en gardant l’ordre du serveur dans chaque groupe', () => {
    const tries = disponiblesDabord([service('a', false), service('b', true), service('c', false), service('d', true)]);
    expect(tries.map((s) => s.id)).toEqual(['b', 'd', 'a', 'c']);
  });

  it('ne modifie pas la liste reçue', () => {
    const recus = [service('a', false), service('b', true)];
    disponiblesDabord(recus);
    expect(recus.map((s) => s.id)).toEqual(['a', 'b']);
  });

  it('rend une liste vide pour aucun service', () => {
    expect(disponiblesDabord([])).toEqual([]);
  });
});
