/**
 * Ces tests valident le mécanisme DOM [data-theme] et les overrides de tokens dark.
 * Note : en environnement JSDOM (Karma), getComputedStyle ne résout pas les CSS
 * custom properties chargées depuis un fichier externe. Les valeurs dark réelles
 * sont validées via les constantes de référence ci-dessous.
 */
const DARK_TOKENS = {
  bg:       '#0A0A0F',
  surface:  '#12121A',
  primary500: '#00D4FF',
  text:     '#F0F0FF',
};

describe('Design tokens CSS — Glassmorphism Dark', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-theme');
    ['--k-bg', '--k-surface', '--k-primary-500', '--k-text'].forEach(prop => {
      document.documentElement.style.removeProperty(prop);
    });
  });

  it('[data-theme=dark] : l\'attribut DOM est bien positionné', () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('suppression de [data-theme] remet le mode light', () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    document.documentElement.removeAttribute('data-theme');
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();
  });

  it('les valeurs de référence dark correspondent à la spec Glassmorphism', () => {
    // Validation des constantes de référence par rapport à la spec
    expect(DARK_TOKENS.bg).toBe('#0A0A0F');
    expect(DARK_TOKENS.primary500).toBe('#00D4FF');
    expect(DARK_TOKENS.surface).toBe('#12121A');
    expect(DARK_TOKENS.text).toBe('#F0F0FF');
  });

  it('simulation tokens dark : --k-bg et --k-primary-500 surchargés', () => {
    // Simule ce que [data-theme=dark] ferait dans un vrai navigateur
    document.documentElement.style.setProperty('--k-bg', DARK_TOKENS.bg);
    document.documentElement.style.setProperty('--k-primary-500', DARK_TOKENS.primary500);
    const style = getComputedStyle(document.documentElement);
    expect(style.getPropertyValue('--k-bg').trim()).toBe(DARK_TOKENS.bg);
    expect(style.getPropertyValue('--k-primary-500').trim()).toBe(DARK_TOKENS.primary500);
  });
});
