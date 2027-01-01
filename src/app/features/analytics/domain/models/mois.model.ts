/**
 * Mois civil, unité des cohortes (`YearMonth` du serveur). Écrit `AAAA-MM` dans l'API et dans l'écran : quatre chiffres
 * ASCII, un tiret, deux chiffres de 01 à 12 (mêmes refus que `PlageCohortes.lireMois` du serveur).
 */
export interface Mois {
  readonly annee: number;
  /** De 1 (janvier) à 12 (décembre). */
  readonly numero: number;
}

const FORMAT_MOIS = /^(\d{4})-(\d{2})$/;

/** Le mois écrit exactement `AAAA-MM`, ou `null` pour toute autre écriture (vide, espaces, mois 00 ou 13…). */
export function lireMois(texte: string): Mois | null {
  const morceaux = FORMAT_MOIS.exec(texte);
  if (morceaux === null) {
    return null;
  }
  const numero = Number(morceaux[2]);
  return numero >= 1 && numero <= 12 ? { annee: Number(morceaux[1]), numero } : null;
}

export function ecrireMois(mois: Mois): string {
  return `${String(mois.annee).padStart(4, '0')}-${String(mois.numero).padStart(2, '0')}`;
}

/** Négatif si `a` précède `b`, positif s'il le suit, zéro pour le même mois. */
export function comparerMois(a: Mois, b: Mois): number {
  return rang(a) - rang(b);
}

export function memeMois(a: Mois, b: Mois): boolean {
  return comparerMois(a, b) === 0;
}

/** Le mois situé `nombre` mois après `mois` (avant, si `nombre` est négatif). */
export function decalerMois(mois: Mois, nombre: number): Mois {
  const cible = rang(mois) + nombre;
  return { annee: Math.floor(cible / 12), numero: (cible % 12) + 1 };
}

/** Nombre de mois de `de` à `a` (négatif si `a` précède `de`). */
export function ecartMois(de: Mois, a: Mois): number {
  return rang(a) - rang(de);
}

/** Mois d'une date, à l'heure locale (comme les dates du serveur, lues sans fuseau). */
export function moisDe(date: Date): Mois {
  return { annee: date.getFullYear(), numero: date.getMonth() + 1 };
}

/** Rang du mois depuis janvier de l'an 0 : rend l'arithmétique des mois entière. */
function rang(mois: Mois): number {
  return mois.annee * 12 + (mois.numero - 1);
}
