import { Coordonnees } from '../../../../shared/geo/coordonnees';

/**
 * Heatmap des demandes par quartier, telle que le serveur la calcule (`GET /admin/analytics/heatmap`, backend #15,
 * ADR 0004). Des agrégats seulement : aucun identifiant d'utilisateur, aucune coordonnée de demande ; la position d'un
 * quartier est le centre de sa zone dans le référentiel.
 */

/** Périodes acceptées par le serveur : ensemble fermé, écrit exactement ainsi (toute autre valeur : 400). */
export const PERIODES_HEATMAP = ['7j', '30j', '90j'] as const;

export type PeriodeHeatmap = (typeof PERIODES_HEATMAP)[number];

/** Période montrée à l'ouverture : un mois donne assez de demandes pour comparer les quartiers dès le début. */
export const PERIODE_PAR_DEFAUT: PeriodeHeatmap = '30j';

export function estPeriodeHeatmap(texte: string): texte is PeriodeHeatmap {
  return (PERIODES_HEATMAP as readonly string[]).includes(texte);
}

/**
 * Satisfaction des clients d'un quartier : part des notes de 4 ou 5 étoiles parmi les notes révélées sur la période.
 * Sous le seuil de notes (5), le serveur ne publie ni le taux ni le nombre de notes favorables (petits effectifs).
 */
export type SatisfactionQuartier =
  | {
      readonly statut: 'CALCULE';
      /** En %, au dixième. */
      readonly taux: number;
      readonly notes: number;
      readonly notesSatisfaisantes: number;
    }
  | { readonly statut: 'NON_CALCULE'; readonly notes: number };

/** Demandes d'une catégorie dans un quartier (au moins une). Le code peut être inconnu de cette version du web. */
export interface DemandesCategorie {
  readonly categorie: string;
  readonly demandes: number;
}

export interface QuartierHeatmap {
  readonly id: string;
  readonly nom: string;
  readonly ville: string;
  /** Centre de la zone du quartier. */
  readonly centre: Coordonnees;
  /** Rayon de la zone, en kilomètres. */
  readonly rayonKm: number;
  /** Demandes de la période rattachées au quartier, tous statuts. */
  readonly demandes: number;
  /** La plus demandée (à égalité : ordre alphabétique du code) ; `null` sans demande. */
  readonly categorieDominante: string | null;
  /** Répartition, de la plus demandée à la moins demandée ; vide sans demande. */
  readonly categories: readonly DemandesCategorie[];
  readonly satisfaction: SatisfactionQuartier;
}

/** Demandes de la période : sur la carte (rattachées à un quartier) et hors carte. La carte n'est pas exhaustive. */
export interface CouvertureHeatmap {
  readonly demandes: number;
  readonly rattachees: number;
  readonly sansCoordonnees: number;
  readonly horsZone: number;
}

/** Règles du taux de satisfaction appliquées par le serveur. */
export interface ReglesSatisfaction {
  /** Note minimale d'un client satisfait (4). */
  readonly noteSatisfaisante: number;
  /** Notes révélées nécessaires pour publier un taux (5). */
  readonly notesMinimales: number;
}

export interface Heatmap {
  readonly periode: PeriodeHeatmap;
  /** Début de la fenêtre glissante (inclus). */
  readonly debut: Date;
  /** Instant du calcul, fin de la fenêtre (incluse). */
  readonly calculeLe: Date;
  /** Jusqu'à quand le serveur sert ce calcul depuis son cache (exclu). */
  readonly valableJusqua: Date;
  readonly regles: ReglesSatisfaction;
  readonly couverture: CouvertureHeatmap;
  /** Tous les quartiers du référentiel, même sans demande : zéro est une information. */
  readonly quartiers: readonly QuartierHeatmap[];
}

/** Demandes d'un quartier : toutes catégories (`null`) ou celles d'une seule catégorie (zéro si elle est absente). */
export function demandesDe(quartier: QuartierHeatmap, categorie: string | null): number {
  if (categorie === null) {
    return quartier.demandes;
  }
  return quartier.categories.find((c) => c.categorie === categorie)?.demandes ?? 0;
}
