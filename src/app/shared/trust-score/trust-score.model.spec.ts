import { unTrustScore, uneMetrique } from './testing/donnees';
import {
  CodeMetrique,
  LIBELLE_COMPTE_VERIFIE,
  MetriqueTrustScore,
  StatutMetrique,
  compteVerifie,
  libelleMetrique,
  longueurArcJauge,
  resumeMetrique,
  scoreBorne,
} from './trust-score.model';

const metrique = (code: CodeMetrique, statut: StatutMetrique, valeur: number | null): MetriqueTrustScore => ({
  code,
  poids: 30,
  statut,
  valeur,
  observations: statut === 'INDISPONIBLE' ? null : 12,
});

describe('Trust Score — présentation', () => {
  it('nomme les cinq métriques du backend (MetriqueTrustScore.java) en français', () => {
    expect(libelleMetrique('NOTE')).toBe('Note des clients');
    expect(libelleMetrique('COMPLETION')).toBe('Prestations menées à terme');
    expect(libelleMetrique('TEMPS_REPONSE')).toBe('Rapidité de réponse');
    expect(libelleMetrique('VERIFICATION')).toBe('Compte vérifié par Kartier');
    expect(libelleMetrique('LITIGES')).toBe('Absence de litiges perdus');
  });

  it('rend le code brut pour une métrique inconnue (ajoutée au backend plus tard)', () => {
    expect(libelleMetrique('ANCIENNETE' as CodeMetrique)).toBe('ANCIENNETE');
  });

  it('résume une métrique retenue par sa valeur sur 100, au dixième, à la française', () => {
    expect(resumeMetrique(metrique('NOTE', 'DISPONIBLE', 82.5))).toBe('82,5 / 100');
    expect(resumeMetrique(metrique('VERIFICATION', 'DISPONIBLE', 100))).toBe('100 / 100');
    expect(resumeMetrique(metrique('LITIGES', 'DISPONIBLE', 0))).toBe('0 / 100');
  });

  it("dit pourquoi une métrique n'entre pas dans le score, sans inventer de valeur", () => {
    expect(resumeMetrique(metrique('COMPLETION', 'INSUFFISANT', null))).toBe('Pas encore assez de données');
    expect(resumeMetrique(metrique('TEMPS_REPONSE', 'INDISPONIBLE', null))).toBe('Pas encore mesuré');
  });

  it("ne prend pas une métrique « disponible » sans valeur pour un zéro", () => {
    expect(resumeMetrique(metrique('NOTE', 'DISPONIBLE', null))).toBe('Pas encore mesuré');
  });
});

describe('Trust Score — jauge', () => {
  const CIRCONFERENCE = 100;

  it('remplit la jauge en proportion du score', () => {
    expect(longueurArcJauge(0, CIRCONFERENCE)).toBe(0);
    expect(longueurArcJauge(82, CIRCONFERENCE)).toBeCloseTo(82, 6);
    expect(longueurArcJauge(100, CIRCONFERENCE)).toBe(100);
  });

  it('laisse la jauge vide sans score (non calculé)', () => {
    expect(longueurArcJauge(null, CIRCONFERENCE)).toBe(0);
  });

  it('borne un score hors de [0, 100] au lieu de dessiner un arc faux', () => {
    expect(scoreBorne(140)).toBe(100);
    expect(scoreBorne(-5)).toBe(0);
    expect(longueurArcJauge(140, CIRCONFERENCE)).toBe(100);
    expect(longueurArcJauge(-5, CIRCONFERENCE)).toBe(0);
  });
});

describe('Trust Score — compte vérifié par Kartier', () => {
  const avecVerification = (verification: MetriqueTrustScore | null) =>
    unTrustScore({
      metriques: [
        uneMetrique({ code: 'NOTE', valeur: 92 }),
        ...(verification === null ? [] : [verification]),
      ],
    });

  it('lit le drapeau « vérifié » du compte dans la métrique VERIFICATION : 100 vérifié, 0 non vérifié', () => {
    expect(compteVerifie(avecVerification(uneMetrique({ code: 'VERIFICATION', poids: 15, valeur: 100, observations: 1 })))).toBeTrue();
    expect(compteVerifie(avecVerification(uneMetrique({ code: 'VERIFICATION', poids: 15, valeur: 0, observations: 1 })))).toBeFalse();
  });

  it('le lit aussi quand le score n’est pas encore calculé (nouveau prestataire vérifié)', () => {
    const nouveau = unTrustScore({
      statut: 'NON_CALCULE',
      score: null,
      metriques: [uneMetrique({ code: 'VERIFICATION', poids: 15, valeur: 100, observations: 1 })],
    });
    expect(compteVerifie(nouveau)).toBeTrue();
  });

  it("ne tient pour vérifié qu'une valeur de 100 exactement", () => {
    expect(compteVerifie(avecVerification(uneMetrique({ code: 'VERIFICATION', valeur: 99.9 })))).toBeFalse();
    expect(compteVerifie(avecVerification(uneMetrique({ code: 'VERIFICATION', valeur: 50 })))).toBeFalse();
  });

  it("ne conclut rien quand la réponse ne le dit pas : l'absence d'information n'est pas un refus", () => {
    expect(compteVerifie(avecVerification(null))).withContext('métrique absente').toBeNull();
    expect(compteVerifie(avecVerification(uneMetrique({ code: 'VERIFICATION', statut: 'INDISPONIBLE', valeur: null, observations: null }))))
      .withContext('métrique indisponible')
      .toBeNull();
    expect(compteVerifie(avecVerification(uneMetrique({ code: 'VERIFICATION', statut: 'DISPONIBLE', valeur: null }))))
      .withContext('disponible sans valeur')
      .toBeNull();
    expect(compteVerifie(avecVerification(uneMetrique({ code: 'VERIFICATION', statut: 'INSUFFISANT', valeur: 100 }))))
      .withContext('valeur hors statut disponible')
      .toBeNull();
  });

  it('nomme le badge comme la métrique et les résultats de recherche', () => {
    expect(LIBELLE_COMPTE_VERIFIE).toBe('Compte vérifié par Kartier');
    expect(libelleMetrique('VERIFICATION')).toBe(LIBELLE_COMPTE_VERIFIE);
  });
});
