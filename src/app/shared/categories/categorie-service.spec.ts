import {
  CATEGORIES_SERVICE,
  CODES_CATEGORIE_SERVICE,
  CategorieService,
  presentationCategorie,
} from './categorie-service';

/** Les douze catégories de `CategorieService.java` (backend), dans l'ordre de l'énumération. */
const CATEGORIES_DU_BACKEND: readonly CategorieService[] = [
  'PLOMBERIE', 'ELECTRICITE', 'JARDINAGE', 'MENAGE', 'GARDIENNAGE', 'COURS_PARTICULIERS',
  'DEMENAGEMENT', 'PEINTURE', 'INFORMATIQUE', 'CUISINE', 'BABY_SITTING', 'AUTRE',
];

describe('Catalogue des catégories de service', () => {
  it("couvre exactement les catégories du backend, dans l'ordre de l'énumération", () => {
    expect(CODES_CATEGORIE_SERVICE).toEqual(CATEGORIES_DU_BACKEND);
    expect(Object.keys(CATEGORIES_SERVICE).sort()).toEqual([...CATEGORIES_DU_BACKEND].sort());
  });

  it('donne à chaque catégorie un libellé français, une icône et une classe de couleur du design system', () => {
    expect(CATEGORIES_SERVICE.ELECTRICITE).toEqual({ libelle: 'Électricité', emoji: '⚡', classe: 'k-cat-electricite' });
    expect(CATEGORIES_SERVICE.COURS_PARTICULIERS.classe).toBe('k-cat-cours-particuliers');
    expect(CATEGORIES_SERVICE.BABY_SITTING.libelle).toBe('Baby-sitting');
  });

  it('attribue une classe de couleur distincte à chaque catégorie (le code couleur doit les distinguer)', () => {
    const classes = CATEGORIES_DU_BACKEND.map((c) => CATEGORIES_SERVICE[c].classe);
    expect(new Set(classes).size).toBe(CATEGORIES_DU_BACKEND.length);
    classes.forEach((classe) => expect(classe).toMatch(/^k-cat-[a-z-]+$/));
  });

  it('présente une catégorie connue telle que le catalogue la décrit', () => {
    expect(presentationCategorie('PLOMBERIE')).toBe(CATEGORIES_SERVICE.PLOMBERIE);
  });

  it('présente une catégorie inconnue (ajoutée au backend plus tard) avec son code brut et la couleur neutre', () => {
    expect(presentationCategorie('MACONNERIE')).toEqual({ libelle: 'MACONNERIE', emoji: '⚙️', classe: 'k-cat-autre' });
  });

  it("ne prend pas une propriété héritée d'Object pour une catégorie", () => {
    expect(presentationCategorie('toString')).toEqual({ libelle: 'toString', emoji: '⚙️', classe: 'k-cat-autre' });
  });
});
