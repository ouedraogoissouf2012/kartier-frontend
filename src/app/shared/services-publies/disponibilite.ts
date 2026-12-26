/**
 * Services publiés par un prestataire, disponibles d'abord ; l'ordre du serveur est conservé dans chaque groupe (tri
 * stable). La liste reçue n'est pas modifiée. Commun aux vues du profil public (administration, client).
 */
export function disponiblesDabord<T extends { readonly disponible: boolean }>(services: readonly T[]): readonly T[] {
  return [...services].sort((a, b) => Number(b.disponible) - Number(a.disponible));
}
