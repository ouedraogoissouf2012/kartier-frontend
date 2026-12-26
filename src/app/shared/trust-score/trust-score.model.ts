/**
 * Trust Score d'un prestataire (backend #6, `GET /prestataires/{id}/trust-score`, `TrustScoreResponse`) : score de 0 à
 * 100 calculé par le serveur à chaque lecture, détaillé par métrique. Le frontend n'en recalcule rien : il présente.
 * Partagé par le profil du prestataire (sa propre vue) et son profil public (vue d'un client).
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

/** Badge d'un compte vérifié par l'équipe Kartier : même libellé que la métrique et que les résultats de recherche. */
export const LIBELLE_COMPTE_VERIFIE = 'Compte vérifié par Kartier';

const LIBELLES_METRIQUE: Readonly<Record<CodeMetrique, string>> = {
  NOTE: 'Note des clients',
  COMPLETION: 'Prestations menées à terme',
  TEMPS_REPONSE: 'Rapidité de réponse',
  VERIFICATION: LIBELLE_COMPTE_VERIFIE,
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

/**
 * Compte vérifié par l'équipe Kartier : le drapeau `verifie` du compte (bascule administrateur), que le serveur reprend
 * dans la métrique VERIFICATION, toujours mesurée (100 vérifié, 0 sinon : `Mesure.verification`), même sans score.
 * C'est la source du badge d'un profil public, comme sur le mobile (PR #44) ; les résultats de recherche donnent le même
 * drapeau (`prestataireVerifie`). `null` si la réponse ne le dit pas : une absence d'information n'est jamais présentée
 * comme un refus.
 *
 * Ce n'est pas la vérification d'identité (KYC) : le statut KYC d'un prestataire n'est lisible que par lui et par
 * l'administration, et sa validation ne met pas `verifie` à jour (backend #38).
 */
export function compteVerifie(trustScore: TrustScore): boolean | null {
  const verification = trustScore.metriques.find((m) => m.code === 'VERIFICATION');
  if (verification === undefined || verification.statut !== 'DISPONIBLE' || verification.valeur === null) {
    return null;
  }
  return verification.valeur === 100;
}
