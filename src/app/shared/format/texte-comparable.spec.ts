import { texteComparable } from './texte-comparable';

describe('texteComparable', () => {
  it('met en minuscules et retire les accents, pour une recherche insensible à la casse et aux accents', () => {
    expect(texteComparable('Électricité À Cocody')).toBe('electricite a cocody');
    expect(texteComparable('KONÉ Aïssata')).toBe('kone aissata');
  });

  it('garde les chiffres, la ponctuation et les espaces tels quels', () => {
    expect(texteComparable('+225 07-00.01')).toBe('+225 07-00.01');
  });

  it('rend la chaîne vide pour un texte vide', () => {
    expect(texteComparable('')).toBe('');
  });
});
