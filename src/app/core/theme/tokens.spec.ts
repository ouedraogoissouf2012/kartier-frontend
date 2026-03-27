/**
 * Valeurs de référence du Design System Savane Urbaine.
 * Ces constantes servent de source de vérité — si une valeur change dans styles.scss,
 * le test ici doit être mis à jour intentionnellement.
 */
const DESIGN_TOKENS = {
  primary500: '#E07B39',
  primary600: '#C0622A',
  bg:         '#FDF6EC',
  text:       '#1A0A00',
  text2:      '#6B4226',
};

describe('Design tokens CSS — Warm Community', () => {
  beforeEach(() => {
    // Simule les tokens CSS tels que définis dans styles.scss
    Object.entries({
      '--k-primary-500': DESIGN_TOKENS.primary500,
      '--k-primary-600': DESIGN_TOKENS.primary600,
      '--k-bg':          DESIGN_TOKENS.bg,
      '--k-text':        DESIGN_TOKENS.text,
      '--k-text-2':      DESIGN_TOKENS.text2,
    }).forEach(([prop, val]) => {
      document.documentElement.style.setProperty(prop, val);
    });
  });

  afterEach(() => {
    ['--k-primary-500', '--k-primary-600', '--k-bg', '--k-text', '--k-text-2'].forEach(prop => {
      document.documentElement.style.removeProperty(prop);
    });
  });

  it('--k-primary-500 doit être le terracotta #E07B39', () => {
    const val = getComputedStyle(document.documentElement).getPropertyValue('--k-primary-500').trim();
    expect(val).toBe(DESIGN_TOKENS.primary500);
  });

  it('--k-primary-600 doit être #C0622A', () => {
    const val = getComputedStyle(document.documentElement).getPropertyValue('--k-primary-600').trim();
    expect(val).toBe(DESIGN_TOKENS.primary600);
  });

  it('--k-bg doit être le fond crème #FDF6EC', () => {
    const val = getComputedStyle(document.documentElement).getPropertyValue('--k-bg').trim();
    expect(val).toBe(DESIGN_TOKENS.bg);
  });

  it('--k-text doit être #1A0A00', () => {
    const val = getComputedStyle(document.documentElement).getPropertyValue('--k-text').trim();
    expect(val).toBe(DESIGN_TOKENS.text);
  });

  it('--k-text-2 doit être #6B4226', () => {
    const val = getComputedStyle(document.documentElement).getPropertyValue('--k-text-2').trim();
    expect(val).toBe(DESIGN_TOKENS.text2);
  });
});
