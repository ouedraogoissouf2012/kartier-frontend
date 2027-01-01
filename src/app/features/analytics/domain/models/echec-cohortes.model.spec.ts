import { estEchecCohortes } from './echec-cohortes.model';

describe('EchecCohortes', () => {
  it('reconnaît les échecs du domaine', () => {
    for (const echec of [
      { type: 'HORS_LIGNE' },
      { type: 'ACCES_REFUSE', motif: null },
      { type: 'PLAGE_REFUSEE', motif: 'Au plus 24 mois de cohortes par requête' },
      { type: 'REFUSEE', motif: null },
      { type: 'INDISPONIBLE', reference: null },
      { type: 'REPONSE_ILLISIBLE' },
    ]) {
      expect(estEchecCohortes(echec)).withContext(echec.type).toBeTrue();
    }
  });

  it('ne prend pas pour un échec une autre erreur (défaut de programmation, échec d’un autre port)', () => {
    for (const valeur of [null, undefined, 'HORS_LIGNE', new TypeError('x'), { type: 'INCONNU' }, { type: 42 }, {}]) {
      expect(estEchecCohortes(valeur)).withContext(String(valeur)).toBeFalse();
    }
  });
});
