import { JetonKartier, lireJeton } from './testing/jetons-css';
import { Rgba, composer, couleurCalculee, couleurCalculeeTexte, luminance, ratioContraste } from './testing/contraste';

/**
 * Jetons sémantiques (rôles) consommés par les pages et les shells (issue #2).
 *
 * Valeurs claires : celles que les pages refaites codaient en dur (le thème clair doit rester identique).
 * Valeurs sombres : la direction « Glassmorphism » (fond #0A0A0F, verre rgba(255,255,255,0.08) + blur(20px),
 * cyan #00D4FF, violet #9B5CF6). Toutes les valeurs sont lues telles que Chrome les calcule depuis styles.scss.
 */
type Attendu = readonly [jeton: JetonKartier, clair: string, sombre: string];

const ROLES: readonly Attendu[] = [
  ['--k-canvas', 'rgb(247, 244, 240)', 'rgb(10, 10, 15)'],
  ['--k-canvas-2', 'rgb(253, 250, 247)', 'rgb(14, 14, 20)'],
  ['--k-card', 'rgb(255, 255, 255)', 'rgba(255, 255, 255, 0.08)'],
  ['--k-card-border', 'rgb(237, 232, 224)', 'rgba(255, 255, 255, 0.1)'],
  ['--k-divider', 'rgb(245, 240, 236)', 'rgba(255, 255, 255, 0.06)'],
  ['--k-fill', 'rgb(247, 244, 240)', 'rgba(255, 255, 255, 0.06)'],
  ['--k-fill-2', 'rgb(253, 250, 247)', 'rgba(255, 255, 255, 0.04)'],
  ['--k-text-strong', 'rgb(13, 13, 26)', 'rgb(240, 240, 255)'],
  ['--k-text-3', 'rgb(176, 128, 96)', 'rgb(148, 148, 180)'],
  ['--k-chrome', 'rgb(13, 13, 26)', 'rgba(255, 255, 255, 0.04)'],
  ['--k-chrome-page', 'rgb(13, 13, 26)', 'rgb(10, 10, 15)'],
  ['--k-amber-on-chrome', 'rgb(244, 168, 81)', 'rgb(185, 154, 249)'],
  ['--k-inverse', 'rgb(13, 13, 26)', 'rgb(240, 240, 255)'],
  ['--k-on-inverse', 'rgb(255, 255, 255)', 'rgb(10, 10, 15)'],
  ['--k-on-primary', 'rgb(255, 255, 255)', 'rgb(10, 10, 15)'],
  ['--k-highlight', 'rgb(255, 208, 128)', 'rgb(176, 122, 248)'],
  ['--k-star', 'rgb(244, 168, 81)', 'rgb(251, 191, 36)'],
  // #8 : étoile pleine d'une note saisie ou lue (sélecteur de la revue), 3:1 au moins sur les surfaces.
  ['--k-star-strong', 'rgb(180, 83, 9)', 'rgb(251, 191, 36)'],
  ['--k-info-bg', 'rgb(239, 246, 255)', 'rgba(96, 165, 250, 0.14)'],
  ['--k-info-text', 'rgb(29, 78, 216)', 'rgb(147, 197, 253)'],
  ['--k-success', 'rgb(5, 150, 105)', 'rgb(52, 211, 153)'],
  ['--k-success-bg', 'rgb(240, 253, 244)', 'rgba(52, 211, 153, 0.14)'],
  ['--k-neutral-bg', 'rgb(241, 245, 249)', 'rgba(148, 163, 184, 0.14)'],
  // #3 : textes des puces de statut, lisibles sur leur teinte, et vert posé sur le chrome (badge vérifié).
  ['--k-success-text', 'rgb(4, 120, 87)', 'rgb(52, 211, 153)'],
  ['--k-neutral-text', 'rgb(71, 85, 105)', 'rgb(148, 163, 184)'],
  ['--k-success-on-chrome', 'rgb(52, 211, 153)', 'rgb(52, 211, 153)'],
  // #5 : texte « en attente » (pièce d'identité à examiner), lisible sur --k-warning-bg.
  ['--k-warning-text', 'rgb(146, 64, 14)', 'rgb(251, 191, 36)'],
  ['--k-danger', 'rgb(239, 68, 68)', 'rgb(248, 113, 113)'],
  ['--k-danger-border', 'rgb(254, 202, 202)', 'rgba(248, 113, 113, 0.35)'],
  ['--k-vitrine-hero', 'rgb(26, 26, 46)', 'rgb(10, 10, 15)'],
  ['--k-vitrine-ink', 'rgb(26, 26, 46)', 'rgb(240, 240, 255)'],
  ['--k-vitrine-muted', 'rgb(107, 107, 128)', 'rgb(160, 160, 184)'],
  ['--k-vitrine-section', 'rgb(255, 255, 255)', 'rgb(10, 10, 15)'],
  ['--k-vitrine-surface', 'rgb(247, 245, 240)', 'rgb(16, 16, 24)'],
  ['--k-vitrine-nav', 'rgba(255, 255, 255, 0.97)', 'rgba(10, 10, 15, 0.72)'],
];

/** Canaux `r, g, b` exposés pour les teintes translucides `rgba(var(--k-…-rgb), α)` : ils doivent suivre leur couleur. */
const CANAUX: readonly (readonly [canaux: JetonKartier, couleur: JetonKartier])[] = [
  ['--k-primary-rgb', '--k-primary-500'],
  ['--k-amber-rgb', '--k-amber-500'],
  ['--k-accent-rgb', '--k-accent'],
  ['--k-info-rgb', '--k-info'],
  ['--k-success-rgb', '--k-success'],
  ['--k-danger-rgb', '--k-danger'],
  ['--k-vitrine-ink-rgb', '--k-vitrine-ink'],
];

function avecTheme(sombre: boolean): void {
  if (sombre) {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
}

describe('Jetons sémantiques — rôles des pages (issue #2)', () => {
  afterEach(() => avecTheme(false));

  it("un jeton absent est signalé, et non confondu avec la couleur héritée du <body>", () => {
    expect(() => couleurCalculee('var(--k-jeton-inexistant)')).toThrowError(/jeton absent/);
  });

  for (const [jeton, clair, sombre] of ROLES) {
    it(`${jeton} vaut ${clair} en clair et ${sombre} en sombre`, () => {
      avecTheme(false);
      expect(couleurCalculeeTexte(`var(${jeton})`)).toBe(clair);
      avecTheme(true);
      expect(couleurCalculeeTexte(`var(${jeton})`)).toBe(sombre);
    });
  }

  for (const [canaux, couleur] of CANAUX) {
    it(`${canaux} correspond à ${couleur} dans les deux thèmes`, () => {
      for (const sombre of [false, true]) {
        avecTheme(sombre);
        expect(couleurCalculeeTexte(`rgb(var(${canaux}))`)).toBe(couleurCalculeeTexte(`var(${couleur})`));
      }
    });
  }

  it('le verre du thème sombre suit la spécification : rgba(255,255,255,0.08) + blur(20px)', () => {
    avecTheme(true);
    expect(couleurCalculeeTexte('var(--k-glass-bg)')).toBe('rgba(255, 255, 255, 0.08)');
    expect(lireJeton('--k-glass-blur')).toBe('BLUR(20PX)');
    expect(couleurCalculeeTexte('var(--k-card)')).toBe(couleurCalculeeTexte('var(--k-glass-bg)'));
  });

  it("le thème clair n'applique aucun flou (rendu inchangé)", () => {
    avecTheme(false);
    expect(lireJeton('--k-glass-blur')).toBe('NONE');
    expect(lireJeton('--k-ambiance')).toBe('NONE');
  });

  it('déclare color-scheme pour que les contrôles natifs (barres de défilement, saisie) suivent le thème', () => {
    avecTheme(false);
    expect(getComputedStyle(document.documentElement).colorScheme).toBe('light');
    avecTheme(true);
    expect(getComputedStyle(document.documentElement).colorScheme).toBe('dark');
  });
});

describe('Contraste des jetons (WCAG 2.x)', () => {
  const AA_TEXTE = 4.5;
  afterEach(() => avecTheme(false));

  /** Fond opaque effectif d'une pile de couches (de la plus haute à la plus basse, la dernière opaque). */
  const fond = (...couches: string[]): Rgba =>
    couches
      .map((c) => couleurCalculee(`var(${c})`))
      .reduceRight((dessous, dessus) => composer(dessus, dessous));

  type Paire = readonly [texte: string, couches: readonly string[]];

  const PAIRES_SOMBRES: readonly Paire[] = [
    ['--k-text-strong', ['--k-canvas']],
    ['--k-text-strong', ['--k-card', '--k-canvas']],
    ['--k-text-2', ['--k-canvas']],
    ['--k-text-2', ['--k-card', '--k-canvas']],
    ['--k-text-3', ['--k-canvas']],
    ['--k-text-3', ['--k-card', '--k-canvas']],
    ['--k-text-3', ['--k-fill', '--k-card', '--k-canvas']],
    ['--k-text-3', ['--k-fill-2', '--k-card', '--k-canvas']],
    ['--k-on-primary', ['--k-primary-500']],
    ['--k-on-primary', ['--k-primary-600']],
    ['--k-on-inverse', ['--k-inverse']],
    ['--k-on-success', ['--k-success']],
    ['--k-on-primary-tint', ['--k-primary-50']],
    ['--k-on-primary-tint-2', ['--k-primary-50']],
    ['--k-primary-500', ['--k-canvas-2']],
    ['--k-info-text', ['--k-info-bg', '--k-card', '--k-canvas']],
    ['--k-success', ['--k-success-bg', '--k-card', '--k-canvas']],
    ['--k-neutral', ['--k-neutral-bg', '--k-card', '--k-canvas']],
    ['--k-success-text', ['--k-success-bg', '--k-card', '--k-canvas']],
    ['--k-neutral-text', ['--k-neutral-bg', '--k-card', '--k-canvas']],
    ['--k-danger', ['--k-card', '--k-canvas']],
    ['--k-danger-strong', ['--k-danger-bg', '--k-card', '--k-canvas']],
    ['--k-warning-text', ['--k-warning-bg', '--k-card', '--k-canvas']],
    ['--k-vitrine-ink', ['--k-vitrine-section']],
    ['--k-vitrine-ink', ['--k-vitrine-surface']],
    ['--k-vitrine-ink', ['--k-card', '--k-vitrine-section']],
    ['--k-vitrine-muted', ['--k-vitrine-section']],
    ['--k-vitrine-muted', ['--k-card', '--k-vitrine-surface']],
    ['--k-vitrine-tag-text', ['--k-vitrine-tag-bg', '--k-card', '--k-vitrine-surface']],
    ['--k-on-vitrine-inverse', ['--k-vitrine-inverse']],
    ['--k-amber-on-chrome', ['--k-vitrine-hero']],
  ];

  for (const [texte, couches] of PAIRES_SOMBRES) {
    it(`sombre : ${texte} sur ${couches.join(' / ')} atteint AA (${AA_TEXTE}:1)`, () => {
      avecTheme(true);
      const ratio = ratioContraste(couleurCalculee(`var(${texte})`), fond(...couches));
      expect(ratio).withContext(`ratio mesuré ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(AA_TEXTE);
    });
  }

  /** Paires déjà conformes dans le thème clair d'origine : elles ne doivent pas régresser. */
  const PAIRES_CLAIRES: readonly Paire[] = [
    ['--k-text-strong', ['--k-canvas']],
    ['--k-text-strong', ['--k-card']],
    ['--k-text-2', ['--k-card']],
    ['--k-info-text', ['--k-info-bg']],
    ['--k-success-text', ['--k-success-bg']],
    ['--k-neutral-text', ['--k-neutral-bg']],
    ['--k-warning-text', ['--k-warning-bg']],
    ['--k-on-primary-tint', ['--k-primary-50']],
    ['--k-on-primary-tint-2', ['--k-primary-50']],
    ['--k-vitrine-ink', ['--k-vitrine-section']],
    ['--k-vitrine-muted', ['--k-vitrine-section']],
  ];

  for (const [texte, couches] of PAIRES_CLAIRES) {
    it(`clair : ${texte} sur ${couches.join(' / ')} reste conforme AA`, () => {
      avecTheme(false);
      const ratio = ratioContraste(couleurCalculee(`var(${texte})`), fond(...couches));
      expect(ratio).withContext(`ratio mesuré ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(AA_TEXTE);
    });
  }
});

describe('Contraste non textuel des étoiles de notation (#8, WCAG 1.4.11)', () => {
  const NON_TEXTE = 3;
  afterEach(() => avecTheme(false));

  const fond = (...couches: string[]): Rgba =>
    couches
      .map((c) => couleurCalculee(`var(${c})`))
      .reduceRight((dessous, dessus) => composer(dessus, dessous));

  /** Étoile pleine (choisie) et évidée (non choisie), sur la boîte d'évaluation et sur le bloc d'une note. */
  const CAS: readonly (readonly [etoile: string, couches: readonly string[]])[] = [
    ['--k-star-strong', ['--k-surface']],
    ['--k-star-strong', ['--k-fill', '--k-surface']],
    ['--k-star-strong', ['--k-card', '--k-canvas']],
    ['--k-text-2', ['--k-surface']],
    ['--k-text-2', ['--k-fill', '--k-surface']],
  ];

  for (const sombre of [false, true]) {
    for (const [etoile, couches] of CAS) {
      it(`${sombre ? 'sombre' : 'clair'} : ${etoile} sur ${couches.join(' / ')} atteint ${NON_TEXTE}:1`, () => {
        avecTheme(sombre);
        const ratio = ratioContraste(couleurCalculee(`var(${etoile})`), fond(...couches));
        expect(ratio).withContext(`ratio mesuré ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(NON_TEXTE);
      });
    }
  }
});

describe('Angular Material suit le thème', () => {
  afterEach(() => avecTheme(false));

  it('le texte saisi dans un champ Material est sombre en clair et clair en sombre', () => {
    avecTheme(false);
    expect(luminance(couleurCalculee('var(--mdc-outlined-text-field-input-text-color)'))).toBeLessThan(0.05);
    avecTheme(true);
    expect(luminance(couleurCalculee('var(--mdc-outlined-text-field-input-text-color)'))).toBeGreaterThan(0.8);
  });

  it('la couleur primaire Material est le terracotta en clair et le cyan en sombre', () => {
    avecTheme(false);
    expect(couleurCalculeeTexte('var(--mdc-outlined-text-field-focus-outline-color)')).toBe('rgb(224, 123, 57)');
    avecTheme(true);
    expect(couleurCalculeeTexte('var(--mdc-outlined-text-field-focus-outline-color)')).toBe('rgb(0, 212, 255)');
  });

  it('les surfaces Material (dialogue, liste déroulante, tableau, carte) prennent les surfaces sombres du design system', () => {
    avecTheme(true);
    const surface = couleurCalculeeTexte('var(--k-surface)');
    expect(couleurCalculeeTexte('var(--mdc-dialog-container-color)')).toBe(surface);
    expect(couleurCalculeeTexte('var(--mdc-elevated-card-container-color)')).toBe(surface);
    expect(couleurCalculeeTexte('var(--mat-table-background-color)')).toBe(surface);
    expect(couleurCalculeeTexte('var(--mat-select-panel-background-color)')).toBe(couleurCalculeeTexte('var(--k-surface-2)'));
  });

  it('les surfaces Material restent celles de Material en clair (rendu inchangé)', () => {
    avecTheme(false);
    expect(couleurCalculeeTexte('var(--mdc-dialog-container-color)')).toBe('rgb(255, 255, 255)');
    expect(couleurCalculeeTexte('var(--mat-select-panel-background-color)')).toBe('rgb(255, 255, 255)');
  });
});
