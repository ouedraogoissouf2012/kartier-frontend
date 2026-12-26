import { TrustScoreApi, versTrustScore } from './trust-score-api';

describe('TrustScoreResponse → TrustScore', () => {
  it('reprend le score, la couverture et les métriques du serveur, dans son ordre', () => {
    const api: TrustScoreApi = {
      prestataireId: 'p1',
      statut: 'CALCULE',
      score: 81,
      couverture: 70,
      metriques: [
        { code: 'NOTE', poids: 30, statut: 'DISPONIBLE', valeur: 87.5, observations: 4 },
        { code: 'VERIFICATION', poids: 15, statut: 'DISPONIBLE', valeur: 100, observations: 1 },
      ],
    };
    expect(versTrustScore(api)).toEqual({
      prestataireId: 'p1',
      statut: 'CALCULE',
      score: 81,
      couverture: 70,
      metriques: [
        { code: 'NOTE', poids: 30, statut: 'DISPONIBLE', valeur: 87.5, observations: 4 },
        { code: 'VERIFICATION', poids: 15, statut: 'DISPONIBLE', valeur: 100, observations: 1 },
      ],
    });
  });

  it('ramène un score, une valeur ou des observations absents (ou null) à null, et garde un zéro', () => {
    const api: TrustScoreApi = {
      prestataireId: 'p1',
      statut: 'NON_CALCULE',
      score: null,
      couverture: 15,
      metriques: [
        { code: 'TEMPS_REPONSE', poids: 15, statut: 'INDISPONIBLE' },
        { code: 'COMPLETION', poids: 25, statut: 'INSUFFISANT', valeur: null, observations: 0 },
      ],
    };
    const trustScore = versTrustScore(api);
    expect(trustScore.score).toBeNull();
    expect(trustScore.metriques[0]).toEqual({ code: 'TEMPS_REPONSE', poids: 15, statut: 'INDISPONIBLE', valeur: null, observations: null });
    expect(trustScore.metriques[1].observations).toBe(0);
  });

  it('lit une liste de métriques absente comme vide', () => {
    expect(versTrustScore({ prestataireId: 'p1', statut: 'NON_CALCULE', couverture: 0 }).metriques).toEqual([]);
  });
});
