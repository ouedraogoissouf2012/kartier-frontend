/**
 * Trust Score d'un prestataire (backend #6, `GET /prestataires/{id}/trust-score`, `TrustScoreResponse`) : score de 0 à
 * 100 calculé par le serveur à chaque lecture, détaillé par métrique. Le frontend n'en recalcule rien : il présente.
 */

/** `CALCULE`, ou `NON_CALCULE` faute d'historique suffisant (aucune métrique comportementale disponible). */
export type StatutTrustScore = 'CALCULE' | 'NON_CALCULE';

/** Les cinq métriques de la formule (`MetriqueTrustScore.java`), dans son ordre. */
export type CodeMetrique = 'NOTE' | 'COMPLETION' | 'TEMPS_REPONSE' | 'VERIFICATION' | 'LITIGES';

/** DISPONIBLE (retenue), INSUFFISANT (trop peu d'observations) ou INDISPONIBLE (aucune source). */
export type StatutMetrique = 'DISPONIBLE' | 'INSUFFISANT' | 'INDISPONIBLE';

export interface MetriqueTrustScore {
  readonly code: CodeMetrique;
  /** Poids nominal dans la formule, en %. */
  readonly poids: number;
  readonly statut: StatutMetrique;
  /** De 0 à 100, au dixième ; `null` si la métrique n'est pas disponible. */
  readonly valeur: number | null;
  readonly observations: number | null;
}

export interface TrustScore {
  readonly prestataireId: string;
  readonly statut: StatutTrustScore;
  /** De 0 à 100 ; `null` si non calculé. */
  readonly score: number | null;
  /** Part de la formule appuyée sur des données, en %. */
  readonly couverture: number;
  readonly metriques: readonly MetriqueTrustScore[];
}

const LIBELLES_METRIQUE: Readonly<Record<CodeMetrique, string>> = {
  NOTE: 'Note des clients',
  COMPLETION: 'Prestations menées à terme',
  TEMPS_REPONSE: 'Rapidité de réponse',
  VERIFICATION: 'Compte vérifié par Kartier',
  LITIGES: 'Absence de litiges perdus',
};

export function libelleMetrique(code: CodeMetrique): string {
  return Object.prototype.hasOwnProperty.call(LIBELLES_METRIQUE, code) ? LIBELLES_METRIQUE[code] : code;
}

const FORMAT_VALEUR = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

/** Valeur d'une métrique retenue, ou la raison pour laquelle elle n'entre pas dans le score. */
export function resumeMetrique(metrique: MetriqueTrustScore): string {
  if (metrique.statut === 'INSUFFISANT') {
    return 'Pas encore assez de données';
  }
  if (metrique.statut === 'DISPONIBLE' && metrique.valeur !== null) {
    return `${FORMAT_VALEUR.format(metrique.valeur)} / 100`;
  }
  return 'Pas encore mesuré';
}

/** Score ramené dans [0, 100] : une valeur aberrante ne doit pas dessiner un arc faux. */
export function scoreBorne(score: number): number {
  return Math.min(100, Math.max(0, score));
}

/** Longueur de l'arc rempli d'une jauge circulaire de circonférence donnée ; vide sans score. */
export function longueurArcJauge(score: number | null, circonference: number): number {
  return score === null ? 0 : (scoreBorne(score) / 100) * circonference;
}
