/**
 * Échelle de couleur de la matrice des cohortes : cinq classes FIXES de 20 points de rétention, du niveau 1 (moins de
 * 20 %) au niveau 5 (80 % et plus), chacune avec sa teinte (rampe séquentielle à une seule teinte, jetons
 * `--k-retention-<niveau>`).
 *
 * Échelle absolue, pas relative à la vue (contrairement à la densité de la carte) : un taux est un pourcentage, borné de
 * 0 à 100 ; une même couleur veut dire la même rétention d'un segment, d'une plage ou d'une visite à l'autre. Seules les
 * mesures ont une classe : un jalon EN_COURS ou SANS_INSCRIT n'a pas de taux (jamais 0 %), il a son propre motif.
 */

export type NiveauRetention = 1 | 2 | 3 | 4 | 5;

export interface ClasseRetention {
  readonly niveau: NiveauRetention;
  /** Plus petit taux de la classe, en % (inclus). */
  readonly min: number;
  /** Taux sous lequel on reste dans la classe, en % (exclu) ; `null` pour la dernière, qui va jusqu'à 100 % inclus. */
  readonly sousLe: number | null;
}

export const CLASSES_RETENTION: readonly ClasseRetention[] = [
  { niveau: 1, min: 0, sousLe: 20 },
  { niveau: 2, min: 20, sousLe: 40 },
  { niveau: 3, min: 40, sousLe: 60 },
  { niveau: 4, min: 60, sousLe: 80 },
  { niveau: 5, min: 80, sousLe: null },
];

/** Classe d'un taux de rétention (en %, de 0 à 100) ; refuse un taux hors de cet intervalle. */
export function classeRetention(taux: number): ClasseRetention {
  if (!(taux >= 0 && taux <= 100)) {
    throw new Error(`Rétention : taux ${taux} hors de [0, 100].`);
  }
  return CLASSES_RETENTION.find((c) => c.sousLe === null || taux < c.sousLe)!;
}
