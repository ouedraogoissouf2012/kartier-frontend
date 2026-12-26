import { nombreFacultatif, texteFacultatif } from './champs-facultatifs';

describe('Champs facultatifs de l’API', () => {
  it('ramène un texte absent, nul ou blanc à null, et garde un texte réel tel quel', () => {
    expect(texteFacultatif(undefined)).toBeNull();
    expect(texteFacultatif(null)).toBeNull();
    expect(texteFacultatif('')).toBeNull();
    expect(texteFacultatif('   ')).toBeNull();
    expect(texteFacultatif(' Cocody ')).toBe(' Cocody ');
  });

  it('ramène un nombre absent ou nul à null, sans confondre zéro avec l’absence', () => {
    expect(nombreFacultatif(undefined)).toBeNull();
    expect(nombreFacultatif(null)).toBeNull();
    expect(nombreFacultatif(0)).toBe(0);
    expect(nombreFacultatif(4.5)).toBe(4.5);
  });
});
