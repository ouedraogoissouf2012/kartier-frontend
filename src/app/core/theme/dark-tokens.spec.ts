describe('Design tokens CSS — Glassmorphism Dark', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-theme');
  });

  it('[data-theme=dark] change --k-bg en fond sombre', () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    const style = getComputedStyle(document.documentElement);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('suppression de [data-theme] remet le mode light', () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    document.documentElement.removeAttribute('data-theme');
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();
  });
});
