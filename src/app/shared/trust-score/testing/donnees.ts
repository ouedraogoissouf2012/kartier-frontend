import { MetriqueTrustScore, TrustScore } from '../trust-score.model';

/** Jeux de données de test du Trust Score, valides par défaut ; chaque test ne précise que ce qui compte pour lui. */

export function uneMetrique(champs: Partial<MetriqueTrustScore> = {}): MetriqueTrustScore {
  return { code: 'NOTE', poids: 30, statut: 'DISPONIBLE', valeur: 92, observations: 12, ...champs };
}

/** Score calculé (78) sur 85 % des critères, compte non vérifié (métrique VERIFICATION à 0). */
export function unTrustScore(champs: Partial<TrustScore> = {}): TrustScore {
  return {
    prestataireId: 'u1',
    statut: 'CALCULE',
    score: 78,
    couverture: 85,
    metriques: [
      uneMetrique({ code: 'NOTE', poids: 30, valeur: 92 }),
      uneMetrique({ code: 'COMPLETION', poids: 25, valeur: 80, observations: 10 }),
      uneMetrique({ code: 'TEMPS_REPONSE', poids: 15, statut: 'INDISPONIBLE', valeur: null, observations: null }),
      uneMetrique({ code: 'VERIFICATION', poids: 15, valeur: 0, observations: 1 }),
      uneMetrique({ code: 'LITIGES', poids: 15, valeur: 100, observations: 6 }),
    ],
    ...champs,
  };
}

/** Score calculé d'un compte vérifié par Kartier (métrique VERIFICATION à 100). */
export function unTrustScoreVerifie(champs: Partial<TrustScore> = {}): TrustScore {
  const base = unTrustScore(champs);
  return {
    ...base,
    metriques: base.metriques.map((m) => (m.code === 'VERIFICATION' ? { ...m, valeur: 100 } : m)),
  };
}

/** Nouveau prestataire : aucun score (NON_CALCULE), seule la vérification du compte est connue. */
export function unTrustScoreNonCalcule(champs: Partial<TrustScore> = {}): TrustScore {
  return unTrustScore({
    statut: 'NON_CALCULE',
    score: null,
    couverture: 15,
    metriques: [
      uneMetrique({ code: 'NOTE', poids: 30, statut: 'INSUFFISANT', valeur: null, observations: 0 }),
      uneMetrique({ code: 'COMPLETION', poids: 25, statut: 'INSUFFISANT', valeur: null, observations: 1 }),
      uneMetrique({ code: 'TEMPS_REPONSE', poids: 15, statut: 'INDISPONIBLE', valeur: null, observations: null }),
      uneMetrique({ code: 'VERIFICATION', poids: 15, valeur: 0, observations: 1 }),
      uneMetrique({ code: 'LITIGES', poids: 15, statut: 'INSUFFISANT', valeur: null, observations: 0 }),
    ],
    ...champs,
  });
}
