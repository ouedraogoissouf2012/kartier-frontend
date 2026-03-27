describe('Design tokens CSS — Warm Community', () => {
  it('le mécanisme CSS custom properties fonctionne', () => {
    document.documentElement.style.setProperty('--k-test', '#E07B39');
    const val = getComputedStyle(document.documentElement)
      .getPropertyValue('--k-test').trim();
    expect(val).toBe('#E07B39');
    document.documentElement.style.removeProperty('--k-test');
  });
});
