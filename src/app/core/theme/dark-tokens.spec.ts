import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';
import { JetonAttendu, lireJeton } from './testing/jetons-css';

/**
 * Palette sombre « Glassmorphism » du Design System Savane Urbaine (issue #2), activée par
 * `[data-theme="dark"]` sur `<html>`.
 *
 * Ces tests lisent les valeurs RÉELLEMENT calculées par Chrome à partir de `src/styles.scss` (voir
 * `testing/jetons-css.ts`) : ils échouent si une valeur sombre change, si le sélecteur `[data-theme="dark"]`
 * ne s'applique plus, ou si ThemeService pose un attribut que la feuille de style ne reconnaît pas.
 */
const PALETTE_SOMBRE: readonly JetonAttendu[] = [
  ['--k-bg', '#0A0A0F', 'fond'],
  ['--k-surface', '#12121A', 'surface des cartes'],
  ['--k-primary-500', '#00D4FF', 'primaire cyan électrique'],
  ['--k-primary-300', '#00A8CC', 'primaire clair'],
  ['--k-amber-500', '#9B5CF6', 'secondaire violet'],
  ['--k-amber-400', '#B07AF8', 'secondaire clair, distinct de --k-amber-500'],
  ['--k-text', '#F0F0FF', 'texte principal'],
  ['--k-text-2', '#B0B0CC', 'texte secondaire'],
  ['--k-accent', '#7DA87B', 'accent vert sauge, identique au thème clair'],
  ['--k-green-500', '#00D4FF', 'alias rétro-compatible, qui suit la palette sombre'],
];

describe('Design tokens CSS — Glassmorphism Dark (thème sombre)', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-theme');
    localStorage.removeItem('theme');
  });

  describe('sous [data-theme="dark"]', () => {
    beforeEach(() => document.documentElement.setAttribute('data-theme', 'dark'));

    for (const [jeton, valeur, role] of PALETTE_SOMBRE) {
      it(`${jeton} (${role}) vaut ${valeur}`, () => {
        expect(lireJeton(jeton)).toBe(valeur);
      });
    }
  });

  it('retirer [data-theme] rétablit la palette claire', () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    expect(lireJeton('--k-bg')).toBe('#0A0A0F');

    document.documentElement.removeAttribute('data-theme');

    expect(lireJeton('--k-bg')).toBe('#FDF6EC');
    expect(lireJeton('--k-primary-500')).toBe('#E07B39');
  });

  it("l'attribut posé par ThemeService active bien la palette sombre de la feuille de style", () => {
    TestBed.configureTestingModule({});
    localStorage.removeItem('theme');
    document.documentElement.removeAttribute('data-theme');
    const themeService = TestBed.inject(ThemeService);

    themeService.toggleTheme();
    expect(lireJeton('--k-bg')).toBe('#0A0A0F');
    expect(lireJeton('--k-primary-500')).toBe('#00D4FF');

    themeService.toggleTheme();
    expect(lireJeton('--k-bg')).toBe('#FDF6EC');
    expect(lireJeton('--k-primary-500')).toBe('#E07B39');
  });
});
