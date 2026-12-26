import { formaterFcfa } from './montant-fcfa';

/** Les espaces insécables de la mise en forme française (U+202F, U+00A0) sont ramenés à des espaces pour comparer. */
const lisible = (texte: string): string => texte.replace(/\s/g, ' ');

describe('formaterFcfa', () => {
  it('groupe les milliers à la française et ajoute la devise', () => {
    expect(lisible(formaterFcfa(5000))).toBe('5 000 F CFA');
    expect(lisible(formaterFcfa(1250000))).toBe('1 250 000 F CFA');
  });

  it("n'affiche pas de décimales (le franc CFA n'a pas de centimes en usage)", () => {
    expect(lisible(formaterFcfa(2500.4))).toBe('2 500 F CFA');
  });

  it('garde la devise et le montant sur une même ligne (espaces insécables)', () => {
    expect(formaterFcfa(5000)).not.toMatch(/ /);
  });
});
