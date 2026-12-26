/**
 * Texte comparable pour une recherche : minuscules et sans accents (« Électricité » → « electricite »). Source unique
 * des recherches insensibles à la casse et aux accents (mot-clé de la recherche client, annuaire administrateur).
 */
export function texteComparable(texte: string): string {
  return texte.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}
