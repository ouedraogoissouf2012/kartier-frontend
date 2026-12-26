import { CODES_CATEGORIE_SERVICE, CATEGORIES_SERVICE } from '../../shared/categories/categorie-service';
import { Rgba, composer, couleurCalculee, ratioContraste } from './testing/contraste';
import { appliquerThemeDeTest } from './testing/theme-de-test';

/**
 * Classes utilitaires du design system utilisées par les pages prestataire (#3) : puces de statut `.k-chip-*`,
 * couleurs de catégorie `.k-cat-*` + `.k-chip-categorie`, carte de statistique `.k-stat-card`. Les couleurs sont lues
 * telles que Chrome les calcule depuis styles.scss, sur des éléments réellement rendus, dans les deux thèmes.
 */
const AA_TEXTE = 4.5;
const THEMES = [
  { nom: 'clair', sombre: false },
  { nom: 'sombre', sombre: true },
] as const;

/** Élément rendu portant `classes`, posé sur une carte (fond de carte sur fond de page). */
function sonde(classes: string): HTMLElement {
  const element = document.createElement('span');
  element.className = classes;
  element.textContent = 'Libellé';
  document.body.appendChild(element);
  return element;
}

function lire(couleurCss: string): Rgba {
  return couleurCalculee(couleurCss);
}

/** Fond opaque effectif d'une puce posée sur une carte de la page : puce / carte / fond de page. */
function fondSurCarte(element: HTMLElement): Rgba {
  const carteSurPage = composer(lire('var(--k-card)'), lire('var(--k-canvas)'));
  return composer(lire(getComputedStyle(element).backgroundColor), carteSurPage);
}

describe('Design system — puces de statut .k-chip-*', () => {
  let elements: HTMLElement[] = [];
  afterEach(() => {
    elements.forEach((e) => e.remove());
    elements = [];
    appliquerThemeDeTest(false);
  });

  const ATTENDUS = [
    { classe: 'k-chip-ouverte', fond: '--k-info-bg', texte: '--k-info-text' },
    { classe: 'k-chip-en_cours', fond: '--k-primary-50', texte: '--k-on-primary-tint-2' },
    { classe: 'k-chip-terminee', fond: '--k-success-bg', texte: '--k-success-text' },
    { classe: 'k-chip-annulee', fond: '--k-neutral-bg', texte: '--k-neutral-text' },
  ] as const;

  for (const { classe, fond, texte } of ATTENDUS) {
    for (const theme of THEMES) {
      it(`${classe} suit les jetons sémantiques et atteint AA en ${theme.nom}`, () => {
        appliquerThemeDeTest(theme.sombre);
        const puce = sonde(`k-chip ${classe}`);
        elements.push(puce);
        const style = getComputedStyle(puce);
        expect(lire(style.backgroundColor)).toEqual(lire(`var(${fond})`));
        expect(lire(style.color)).toEqual(lire(`var(${texte})`));
        const ratio = ratioContraste(lire(style.color), fondSurCarte(puce));
        expect(ratio).withContext(`ratio mesuré ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(AA_TEXTE);
      });
    }
  }

  it('une demande terminée reste « succès » et une annulée « neutre » dans les deux thèmes (plus de violet ni de rouge en clair)', () => {
    for (const theme of THEMES) {
      appliquerThemeDeTest(theme.sombre);
      const terminee = sonde('k-chip k-chip-terminee');
      const annulee = sonde('k-chip k-chip-annulee');
      elements.push(terminee, annulee);
      const vert = lire(getComputedStyle(terminee).color);
      expect(vert.g).withContext(`terminée en ${theme.nom}`).toBeGreaterThan(vert.r);
      expect(vert.g).withContext(`terminée en ${theme.nom}`).toBeGreaterThan(vert.b);
      const gris = lire(getComputedStyle(annulee).color);
      expect(Math.abs(gris.r - gris.b)).withContext(`annulée en ${theme.nom}`).toBeLessThan(40);
    }
  });
});

describe('Design system — couleurs de catégorie .k-cat-*', () => {
  let elements: HTMLElement[] = [];
  afterEach(() => {
    elements.forEach((e) => e.remove());
    elements = [];
    appliquerThemeDeTest(false);
  });

  for (const theme of THEMES) {
    for (const code of CODES_CATEGORIE_SERVICE) {
      const { classe } = CATEGORIES_SERVICE[code];
      it(`${classe} : puce de catégorie lisible (AA) en ${theme.nom}`, () => {
        appliquerThemeDeTest(theme.sombre);
        const puce = sonde(`k-chip k-chip-categorie ${classe}`);
        elements.push(puce);
        const ratio = ratioContraste(lire(getComputedStyle(puce).color), fondSurCarte(puce));
        expect(ratio).withContext(`ratio mesuré ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(AA_TEXTE);
      });
    }

    it(`chaque catégorie a sa propre couleur en ${theme.nom} (le code couleur les distingue)`, () => {
      appliquerThemeDeTest(theme.sombre);
      const couleurs = CODES_CATEGORIE_SERVICE.map((code) => {
        const puce = sonde(`k-chip k-chip-categorie ${CATEGORIES_SERVICE[code].classe}`);
        elements.push(puce);
        return getComputedStyle(puce).color;
      });
      expect(new Set(couleurs).size).toBe(CODES_CATEGORIE_SERVICE.length);
    });
  }

  it('la couleur de catégorie change avec le thème (texte foncé en clair, clair en sombre)', () => {
    appliquerThemeDeTest(false);
    const enClair = sonde('k-chip k-chip-categorie k-cat-plomberie');
    elements.push(enClair);
    expect(getComputedStyle(enClair).color).toBe('rgb(29, 78, 216)');
    expect(getComputedStyle(enClair).backgroundColor).toBe('rgb(219, 234, 254)');
    appliquerThemeDeTest(true);
    expect(getComputedStyle(enClair).color).toBe('rgb(147, 197, 253)');
    expect(getComputedStyle(enClair).backgroundColor).toBe('rgba(96, 165, 250, 0.16)');
  });

  it('sans classe de catégorie, une puce de catégorie ne prend aucune couleur parasite', () => {
    const orpheline = sonde('k-chip k-chip-categorie');
    elements.push(orpheline);
    expect(getComputedStyle(orpheline).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  });
});

describe('Design system — carte de statistique .k-stat-card', () => {
  let carte: HTMLElement;
  beforeEach(() => {
    carte = sonde('k-stat-card');
    // .k-stat-card anime tout (`transition: all`) : juste après la bascule de thème, Chrome renverrait la valeur de
    // départ de la transition. On mesure la valeur au repos.
    carte.style.transition = 'none';
  });
  afterEach(() => {
    carte.remove();
    appliquerThemeDeTest(false);
  });

  it('est une carte blanche en clair et du verre flouté en sombre, comme les autres cartes', () => {
    appliquerThemeDeTest(false);
    expect(getComputedStyle(carte).backgroundColor).toBe('rgb(255, 255, 255)');
    expect(getComputedStyle(carte).backdropFilter).toBe('none');
    appliquerThemeDeTest(true);
    expect(getComputedStyle(carte).backgroundColor).toBe('rgba(255, 255, 255, 0.08)');
    expect(getComputedStyle(carte).backdropFilter).toBe('blur(20px)');
  });
});

describe('Design system — vert posé sur le chrome', () => {
  afterEach(() => appliquerThemeDeTest(false));

  it('--k-success-on-chrome reste lisible (AA) sur sa teinte, sur le chrome, dans les deux thèmes', () => {
    for (const theme of THEMES) {
      appliquerThemeDeTest(theme.sombre);
      const chrome = composer(lire('var(--k-chrome)'), lire('var(--k-canvas)'));
      const teinte = composer(lire('rgba(var(--k-success-rgb), 0.16)'), chrome);
      const ratio = ratioContraste(lire('var(--k-success-on-chrome)'), teinte);
      expect(ratio).withContext(`${theme.nom} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(AA_TEXTE);
    }
  });
});
