import { estEchecHeatmap } from './echec-heatmap.model';

describe('Échec de lecture de la heatmap', () => {
  it('reconnaît chaque échec typé du port', () => {
    expect(estEchecHeatmap({ type: 'HORS_LIGNE' })).toBeTrue();
    expect(estEchecHeatmap({ type: 'ACCES_REFUSE', motif: null })).toBeTrue();
    expect(estEchecHeatmap({ type: 'ACCES_REFUSE', motif: 'Compte désactivé' })).toBeTrue();
    expect(estEchecHeatmap({ type: 'REFUSEE', motif: null })).toBeTrue();
    expect(estEchecHeatmap({ type: 'INDISPONIBLE' })).toBeTrue();
    expect(estEchecHeatmap({ type: 'REPONSE_ILLISIBLE' })).toBeTrue();
  });

  it('refuse tout le reste : une erreur HTTP brute n’est pas un échec du domaine', () => {
    for (const autre of [null, undefined, 'HORS_LIGNE', {}, { type: 'INCONNU' }, { status: 403 }, new Error('x')]) {
      expect(estEchecHeatmap(autre)).withContext(String(autre)).toBeFalse();
    }
  });
});
