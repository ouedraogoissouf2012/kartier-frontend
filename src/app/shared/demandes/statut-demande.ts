/**
 * Statuts d'une demande, ceux du backend (`domain/model/StatutDemande.java`), communs aux espaces client et
 * prestataire. OUVERTE → EN_COURS | ANNULEE ; EN_COURS → TERMINEE ; TERMINEE et ANNULEE sont définitifs.
 */
export const STATUTS_DEMANDE = ['OUVERTE', 'EN_COURS', 'TERMINEE', 'ANNULEE'] as const;
export type StatutDemande = (typeof STATUTS_DEMANDE)[number];

export function estStatutConnu(statut: string): statut is StatutDemande {
  return (STATUTS_DEMANDE as readonly string[]).includes(statut);
}

/**
 * Suffixe de classe d'un statut (`ouverte`, `en_cours`…), pour les puces du design system (`.k-chip-<suffixe>`) et
 * les accents de couleur des pages. Un statut inconnu (ajouté au backend avant le frontend) prend le style neutre
 * d'une demande annulée.
 */
export function suffixeStatut(statut: string): string {
  return estStatutConnu(statut) ? statut.toLowerCase() : 'annulee';
}
