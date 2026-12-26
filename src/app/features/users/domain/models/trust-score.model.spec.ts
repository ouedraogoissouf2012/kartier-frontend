import { unTrustScore } from '../../testing/donnees';
import { presentationTrustScore } from './trust-score.model';

describe('Trust Score (administration)', () => {
  it('montre le score calculé par le serveur, sur 100', () => {
    expect(presentationTrustScore(unTrustScore({ score: 78, couverture: 100 }))).toEqual({
      calcule: true,
      valeur: '78',
      detail: null,
      libelleAccessible: 'Trust Score : 78 sur 100',
    });
  });

  it('dit quand le score ne repose que sur une partie des critères', () => {
    const p = presentationTrustScore(unTrustScore({ score: 64, couverture: 60 }));
    expect(p.detail).toBe('sur 60 % des critères');
    expect(p.libelleAccessible).toBe('Trust Score : 64 sur 100, calculé sur 60 % des critères');
  });

  it('borne un score aberrant dans [0, 100] plutôt que d’afficher une valeur impossible', () => {
    expect(presentationTrustScore(unTrustScore({ score: 140 })).valeur).toBe('100');
    expect(presentationTrustScore(unTrustScore({ score: -5 })).valeur).toBe('0');
  });

  it('distingue un score nul (0) d’un score non calculé', () => {
    expect(presentationTrustScore(unTrustScore({ score: 0 })).valeur).toBe('0');
    expect(presentationTrustScore(unTrustScore({ score: 0 })).calcule).toBeTrue();
  });

  it("n'invente aucun score faute d'historique", () => {
    expect(presentationTrustScore(unTrustScore({ statut: 'NON_CALCULE', score: null, couverture: 20 }))).toEqual({
      calcule: false,
      valeur: 'Non calculé',
      detail: 'historique insuffisant',
      libelleAccessible: 'Trust Score non calculé : historique insuffisant',
    });
  });

  it('traite un score annoncé calculé mais absent comme non calculé', () => {
    expect(presentationTrustScore(unTrustScore({ statut: 'CALCULE', score: null })).calcule).toBeFalse();
  });

  it('suit le statut du serveur : « non calculé » l’emporte même si un score l’accompagne', () => {
    expect(presentationTrustScore(unTrustScore({ statut: 'NON_CALCULE', score: 40 })).calcule).toBeFalse();
    expect(presentationTrustScore(unTrustScore({ statut: 'INCONNU', score: 40 })).valeur).toBe('Non calculé');
  });
});
