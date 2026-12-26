/**
 * État d'une donnée chargée depuis l'API. Distinguer « en cours », « échec » et « prête » évite d'afficher un échec
 * comme une liste vide : une liste vide est une donnée prête, un échec est un état à part, avec son message.
 */
export type EtatChargement<T> =
  | { readonly statut: 'chargement' }
  | { readonly statut: 'erreur'; readonly message: string }
  | { readonly statut: 'pret'; readonly donnees: T };

export const EN_CHARGEMENT: EtatChargement<never> = { statut: 'chargement' };

export function etatPret<T>(donnees: T): EtatChargement<T> {
  return { statut: 'pret', donnees };
}

export function etatErreur(message: string): EtatChargement<never> {
  return { statut: 'erreur', message };
}

/** Données d'un état prêt, `null` sinon (pratique dans les gabarits). */
export function donneesDe<T>(etat: EtatChargement<T>): T | null {
  return etat.statut === 'pret' ? etat.donnees : null;
}
