/**
 * Lecture du Trust Score en trois niveaux, propre aux applications Kartier.
 *
 * Le serveur ne publie que le score, de 0 à 100 (backend #6) : il ne définit aucun niveau. Les seuils sont ceux du
 * mobile (issue mobile #10, PR #48 : « rouge < 40, orange 40-70, vert > 70 ») pour que les deux clients disent la même
 * chose ; c'est une lecture du score pour le rendre parlant d'un coup d'œil, présentée comme telle à l'écran
 * (`REPERES_NIVEAUX`), jamais comme une donnée du serveur. Si le serveur publie un jour des niveaux, il faudra s'y
 * aligner. La couleur n'est jamais seule : chaque niveau a son libellé et son image (une, deux ou trois barres pleines).
 */
export type NiveauConfiance = 'faible' | 'moyen' | 'eleve';

/** Plus petit score d'un niveau « moyen » ; en dessous, le niveau est « faible ». */
export const SCORE_MIN_MOYEN = 40;

/** Plus grand score d'un niveau « moyen » ; au-delà, le niveau est « élevé ». */
export const SCORE_MAX_MOYEN = 70;

/** Niveau d'un score de 0 à 100 ; `null` pour un score impossible (hors bornes ou non fini) : il n'a pas de niveau. */
export function niveauConfiance(score: number): NiveauConfiance | null {
  if (!Number.isFinite(score) || score < 0 || score > 100) {
    return null;
  }
  if (score < SCORE_MIN_MOYEN) {
    return 'faible';
  }
  return score <= SCORE_MAX_MOYEN ? 'moyen' : 'eleve';
}

/** Couleur de statut d'un niveau : danger, attention, succès ; neutre sans score (ni bon, ni mauvais). */
export type TonNiveau = 'danger' | 'attention' | 'succes' | 'neutre';

export interface PresentationNiveau {
  /** `null` : pas encore de score. */
  readonly niveau: NiveauConfiance | null;
  readonly libelle: string;
  /** Barres pleines sur trois (même image que le mobile) ; 0 sans score, qui n'est montré par aucune barre. */
  readonly barres: 0 | 1 | 2 | 3;
  readonly ton: TonNiveau;
}

const PRESENTATIONS: Readonly<Record<NiveauConfiance, PresentationNiveau>> = {
  faible: { niveau: 'faible', libelle: 'Confiance faible', barres: 1, ton: 'danger' },
  moyen: { niveau: 'moyen', libelle: 'Confiance moyenne', barres: 2, ton: 'attention' },
  eleve: { niveau: 'eleve', libelle: 'Confiance élevée', barres: 3, ton: 'succes' },
};

const SANS_SCORE: PresentationNiveau = { niveau: null, libelle: 'Pas encore de score', barres: 0, ton: 'neutre' };

/**
 * Présentation du niveau d'un score ; « Pas encore de score » sans score (jamais 0 à la place) ; `null` pour un score
 * impossible : aucun badge plutôt qu'un niveau faux.
 */
export function presentationNiveau(score: number | null): PresentationNiveau | null {
  if (score === null) {
    return SANS_SCORE;
  }
  const niveau = niveauConfiance(score);
  return niveau === null ? null : PRESENTATIONS[niveau];
}

/** Les seuils dits comme une lecture du score : le serveur ne publie aucun niveau. */
export const REPERES_NIVEAUX =
  `Lecture du score : confiance faible en dessous de ${SCORE_MIN_MOYEN}, moyenne de ${SCORE_MIN_MOYEN} à ${SCORE_MAX_MOYEN}, `
  + `élevée au-delà de ${SCORE_MAX_MOYEN}.`;
