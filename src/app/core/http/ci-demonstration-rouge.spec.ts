// TEMPORAIRE (#16) : prouve qu'un test rouge rend la CI rouge. Retiré par le commit suivant.
describe('Démonstration CI bloquante (#16)', () => {
  it('échoue volontairement', () => {
    expect(1 + 1).withContext('test rouge volontaire : la CI doit échouer').toBe(3);
  });
});
