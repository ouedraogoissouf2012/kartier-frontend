import { JetonAttendu, lireJeton } from './testing/jetons-css';

/**
 * Palette claire « Warm Community » du Design System Savane Urbaine (issue #2).
 *
 * Ces tests lisent les valeurs RÉELLEMENT calculées par Chrome à partir de `src/styles.scss` (voir
 * `testing/jetons-css.ts`) : modifier une valeur dans la feuille de style sans mettre à jour cette table de
 * référence fait échouer le test, et inversement.
 */
const PALETTE_CLAIRE: readonly JetonAttendu[] = [
  ['--k-primary-500', '#E07B39', 'primaire terracotta'],
  ['--k-primary-600', '#C0622A', 'primaire foncé (survol, dégradés)'],
  ['--k-amber-500', '#F4A851', 'secondaire ambre chaud'],
  ['--k-accent', '#7DA87B', 'accent vert sauge'],
  ['--k-bg', '#FDF6EC', 'fond crème'],
  ['--k-surface', '#FFFFFF', 'surface des cartes'],
  ['--k-text', '#1A0A00', 'texte principal'],
  ['--k-text-2', '#6B4226', 'texte secondaire'],
];

/**
 * Les composants antérieurs au design system utilisent `--k-green-*` : ces alias doivent désigner la palette
 * terracotta, sinon ces composants changent de couleur sans que personne ne s'en aperçoive.
 */
const ALIAS_RETRO_COMPATIBLES: readonly JetonAttendu[] = [
  ['--k-green-50', '#FCF0E8', 'alias de --k-primary-50'],
  ['--k-green-500', '#E07B39', 'alias de --k-primary-500'],
  ['--k-green-600', '#C0622A', 'alias de --k-primary-600'],
  ['--k-green-700', '#A15020', 'alias de --k-primary-700'],
];

describe('Design tokens CSS — Warm Community (thème clair)', () => {
  beforeEach(() => {
    // Le thème clair est celui de :root, en l'absence de [data-theme].
    document.documentElement.removeAttribute('data-theme');
  });

  for (const [jeton, valeur, role] of PALETTE_CLAIRE) {
    it(`${jeton} (${role}) vaut ${valeur}`, () => {
      expect(lireJeton(jeton)).toBe(valeur);
    });
  }

  for (const [jeton, valeur, role] of ALIAS_RETRO_COMPATIBLES) {
    it(`${jeton} (${role}) se résout en ${valeur}`, () => {
      expect(lireJeton(jeton)).toBe(valeur);
    });
  }
});
