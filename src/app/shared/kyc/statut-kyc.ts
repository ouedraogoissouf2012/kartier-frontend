/**
 * Statut de la vérification d'identité d'un prestataire (KYC), source unique du frontend : kartier-backend `StatutKyc`
 * (#8). Partagé par l'administration (file d'examen, annuaire) et l'espace prestataire (badge, envoi de la pièce).
 *
 * - `NOT_SUBMITTED` : aucune pièce envoyée (aucun dossier en base) ;
 * - `PENDING` : pièce envoyée, en attente de l'examen d'un administrateur ;
 * - `APPROVED` : identité vérifiée, définitif ;
 * - `REJECTED` : pièce refusée avec un motif ; une autre peut être envoyée.
 */
export const STATUTS_KYC = ['NOT_SUBMITTED', 'PENDING', 'APPROVED', 'REJECTED'] as const;
export type StatutKyc = (typeof STATUTS_KYC)[number];

export function estStatutKyc(statut: string): statut is StatutKyc {
  return (STATUTS_KYC as readonly string[]).includes(statut);
}

/**
 * Une pièce s'envoie si aucune ne l'a été, ou si la précédente a été refusée ; jamais pendant l'examen ni après
 * validation. Même règle que le serveur (`StatutKyc.permetSoumission`), qui refuse sinon l'envoi (409) : elle ne sert
 * qu'à ne pas proposer un envoi voué à l'échec. Un statut inconnu ne permet rien.
 */
export function permetSoumission(statut: string): boolean {
  return statut === 'NOT_SUBMITTED' || statut === 'REJECTED';
}
