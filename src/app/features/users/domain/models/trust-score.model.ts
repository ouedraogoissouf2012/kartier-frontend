/**
 * Trust Score d'un prestataire tel que l'administration le résume (backend #6, `GET /prestataires/{id}/trust-score`,
 * `TrustScoreResponse`). Le score est calculé par le serveur à chaque lecture ; le frontend n'en recalcule rien et
 * n'en tire aucun jugement (aucun seuil n'est défini par le produit) : il le présente.
 */
export interface ResumeTrustScore {
  readonly prestataireId: string;
  /** `CALCULE`, ou `NON_CALCULE` faute d'historique suffisant. */
  readonly statut: string;
  /** De 0 à 100 ; `null` si non calculé. */
  readonly score: number | null;
  /** Part de la formule appuyée sur des données, en %. */
  readonly couverture: number;
}

export interface PresentationTrustScore {
  readonly calcule: boolean;
  /** Valeur affichée : le score sur 100, ou « Non calculé ». */
  readonly valeur: string;
  /** Précision affichée sous la valeur ; `null` si le score repose sur tous les critères. */
  readonly detail: string | null;
  /** Phrase complète pour les lecteurs d'écran. */
  readonly libelleAccessible: string;
}

export function presentationTrustScore(trustScore: ResumeTrustScore): PresentationTrustScore {
  if (trustScore.statut !== 'CALCULE' || trustScore.score === null) {
    return {
      calcule: false,
      valeur: 'Non calculé',
      detail: 'historique insuffisant',
      libelleAccessible: 'Trust Score non calculé : historique insuffisant',
    };
  }
  const valeur = String(Math.round(Math.min(100, Math.max(0, trustScore.score))));
  const partiel = trustScore.couverture < 100;
  return {
    calcule: true,
    valeur,
    detail: partiel ? `sur ${trustScore.couverture} % des critères` : null,
    libelleAccessible: `Trust Score : ${valeur} sur 100${partiel ? `, calculé sur ${trustScore.couverture} % des critères` : ''}`,
  };
}
