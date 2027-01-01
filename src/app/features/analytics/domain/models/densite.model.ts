/**
 * Échelle de densité de la carte : des classes de nombres de demandes, chacune avec sa teinte (rampe séquentielle à
 * une seule teinte, du clair au foncé en thème clair, du sombre au vif en thème sombre ; jetons `--k-densite-<n>`).
 *
 * - La classe « zéro » (aucune demande) vient toujours en premier, sans teinte : un quartier sans demande est une
 *   information (quartier mal desservi ou sans besoin), il reste visible et se distingue sans la couleur (contour
 *   pointillé, nombre affiché).
 * - Les demandes de 1 au maximum affiché sont réparties en quatre classes au plus, de même largeur entière : des bornes
 *   lisibles dans la légende (« 1 à 25 »), sans classe vide. Les teintes sont étalées sur la rampe : la classe la plus
 *   haute prend toujours la teinte la plus forte, deux classes voisines restent distinctes.
 * - L'échelle est relative à la vue (période, catégorie) : la légende donne toujours les bornes, la couleur seule ne
 *   porte jamais l'information.
 */

/** Nombre de teintes de la rampe (hors « zéro »). */
export const NOMBRE_TEINTES = 4;

export type Teinte = 0 | 1 | 2 | 3 | 4;

export interface ClasseDensite {
  /** Plus petit nombre de demandes de la classe (inclus). */
  readonly min: number;
  /** Plus grand nombre de demandes de la classe (inclus). */
  readonly max: number;
  /** 0 pour « aucune demande », puis 1 (faible) à 4 (forte). */
  readonly teinte: Teinte;
}

export interface EchelleDensite {
  /** Classes contiguës, de 0 au maximum affiché ; la première est la classe « zéro ». */
  readonly classes: readonly ClasseDensite[];
}

const CLASSE_ZERO: ClasseDensite = { min: 0, max: 0, teinte: 0 };

/** Teintes d'une échelle de 1 à 4 classes : étalées, la dernière toujours la plus forte. */
const TEINTES_PAR_NOMBRE_DE_CLASSES: Readonly<Record<number, readonly Teinte[]>> = {
  1: [4],
  2: [1, 4],
  3: [1, 3, 4],
  4: [1, 2, 3, 4],
};

export function echelleDensite(maximum: number): EchelleDensite {
  if (!Number.isInteger(maximum) || maximum < 0) {
    throw new Error(`Échelle de densité : maximum invalide (${maximum}), un entier positif ou nul est attendu.`);
  }
  if (maximum === 0) {
    return { classes: [CLASSE_ZERO] };
  }
  const largeur = Math.ceil(maximum / NOMBRE_TEINTES);
  const bornes: { min: number; max: number }[] = [];
  for (let min = 1; min <= maximum; min += largeur) {
    bornes.push({ min, max: Math.min(min + largeur - 1, maximum) });
  }
  const teintes = TEINTES_PAR_NOMBRE_DE_CLASSES[bornes.length];
  return { classes: [CLASSE_ZERO, ...bornes.map((b, i) => ({ ...b, teinte: teintes[i] }))] };
}

/** Classe d'un nombre de demandes ; refuse un nombre hors de l'échelle (calculée sur le maximum affiché). */
export function classeDe(demandes: number, echelle: EchelleDensite): ClasseDensite {
  const classe = echelle.classes.find((c) => demandes >= c.min && demandes <= c.max);
  if (classe === undefined) {
    throw new Error(`Densité : ${demandes} demandes est hors de l’échelle affichée.`);
  }
  return classe;
}
