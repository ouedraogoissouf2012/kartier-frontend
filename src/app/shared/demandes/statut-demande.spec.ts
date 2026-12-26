import { STATUTS_DEMANDE, estStatutConnu, suffixeStatut } from './statut-demande';

describe('Statuts de demande', () => {
  it('reprend les quatre statuts du backend, dans l’ordre de son énumération', () => {
    expect(STATUTS_DEMANDE).toEqual(['OUVERTE', 'EN_COURS', 'TERMINEE', 'ANNULEE']);
  });

  it('reconnaît un statut du backend et refuse un statut inconnu', () => {
    for (const statut of STATUTS_DEMANDE) {
      expect(estStatutConnu(statut)).withContext(statut).toBeTrue();
    }
    expect(estStatutConnu('ACCEPTEE')).toBeFalse();
    expect(estStatutConnu('ouverte')).toBeFalse();
  });

  it('donne le suffixe de classe du statut, neutre pour un statut inconnu', () => {
    expect(suffixeStatut('OUVERTE')).toBe('ouverte');
    expect(suffixeStatut('EN_COURS')).toBe('en_cours');
    expect(suffixeStatut('TERMINEE')).toBe('terminee');
    expect(suffixeStatut('ANNULEE')).toBe('annulee');
    expect(suffixeStatut('EN_LITIGE')).toBe('annulee');
  });
});
