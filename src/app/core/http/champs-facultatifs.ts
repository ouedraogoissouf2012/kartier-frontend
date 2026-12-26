/**
 * Champs facultatifs des contrats JSON de l'API : absents, `null`, ou (pour un texte) blancs. Les traductions vers les
 * modèles du domaine les ramènent tous à `null`, pour que les pages n'aient qu'un seul « absent » à traiter.
 */
export type Facultatif<T> = T | null | undefined;

/** Texte facultatif : absent, `null` ou blanc → `null` ; sinon le texte tel quel. */
export function texteFacultatif(valeur: Facultatif<string>): string | null {
  return valeur === null || valeur === undefined || valeur.trim() === '' ? null : valeur;
}

/** Nombre facultatif : absent ou `null` → `null` ; zéro reste zéro. */
export function nombreFacultatif(valeur: Facultatif<number>): number | null {
  return valeur === null || valeur === undefined ? null : valeur;
}
