/**
 * Catégories de service, telles que le backend les définit (`domain/model/CategorieService.java`), et leur présentation
 * commune à toutes les pages : libellé français, icône, et classe de couleur du design system (`.k-cat-*`, voir
 * `styles/_categories.scss`) qui pose `--k-cat` (texte et icône) et `--k-cat-bg` (teinte de fond) selon le thème.
 */

/** Codes des catégories, dans l'ordre de l'énumération du backend. */
export const CODES_CATEGORIE_SERVICE = [
  'PLOMBERIE', 'ELECTRICITE', 'JARDINAGE', 'MENAGE', 'GARDIENNAGE', 'COURS_PARTICULIERS',
  'DEMENAGEMENT', 'PEINTURE', 'INFORMATIQUE', 'CUISINE', 'BABY_SITTING', 'AUTRE',
] as const;

export type CategorieService = (typeof CODES_CATEGORIE_SERVICE)[number];

export interface PresentationCategorie {
  readonly libelle: string;
  readonly emoji: string;
  /** Classe du design system qui fixe les couleurs de la catégorie dans le thème courant. */
  readonly classe: string;
}

export const CATEGORIES_SERVICE: Readonly<Record<CategorieService, PresentationCategorie>> = {
  PLOMBERIE:          { libelle: 'Plomberie',          emoji: '🔧', classe: 'k-cat-plomberie' },
  ELECTRICITE:        { libelle: 'Électricité',        emoji: '⚡', classe: 'k-cat-electricite' },
  JARDINAGE:          { libelle: 'Jardinage',          emoji: '🌿', classe: 'k-cat-jardinage' },
  MENAGE:             { libelle: 'Ménage',             emoji: '🧹', classe: 'k-cat-menage' },
  GARDIENNAGE:        { libelle: 'Gardiennage',        emoji: '🔒', classe: 'k-cat-gardiennage' },
  COURS_PARTICULIERS: { libelle: 'Cours particuliers', emoji: '📚', classe: 'k-cat-cours-particuliers' },
  DEMENAGEMENT:       { libelle: 'Déménagement',       emoji: '📦', classe: 'k-cat-demenagement' },
  PEINTURE:           { libelle: 'Peinture',           emoji: '🎨', classe: 'k-cat-peinture' },
  INFORMATIQUE:       { libelle: 'Informatique',       emoji: '💻', classe: 'k-cat-informatique' },
  CUISINE:            { libelle: 'Cuisine',            emoji: '🍳', classe: 'k-cat-cuisine' },
  BABY_SITTING:       { libelle: 'Baby-sitting',       emoji: '👶', classe: 'k-cat-baby-sitting' },
  AUTRE:              { libelle: 'Autre',              emoji: '⚙️', classe: 'k-cat-autre' },
};

export function estCategorieService(code: string): code is CategorieService {
  return Object.prototype.hasOwnProperty.call(CATEGORIES_SERVICE, code);
}

/**
 * Présentation d'une catégorie reçue de l'API. Une catégorie inconnue (ajoutée au backend avant le frontend) reste
 * lisible : son code brut, l'icône et la couleur neutres de « Autre ».
 */
export function presentationCategorie(code: string): PresentationCategorie {
  if (estCategorieService(code)) {
    return CATEGORIES_SERVICE[code];
  }
  return { libelle: code, emoji: CATEGORIES_SERVICE.AUTRE.emoji, classe: CATEGORIES_SERVICE.AUTRE.classe };
}
