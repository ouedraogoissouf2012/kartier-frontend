import { CLASSES_RETENTION, classeRetention } from './classe-retention.model';

describe('Classes de rétention (échelle FIXE de la matrice des cohortes)', () => {
  it('cinq classes de 20 points, contiguës, de 0 à 100 %', () => {
    expect(CLASSES_RETENTION.map((c) => [c.niveau, c.min, c.sousLe])).toEqual([
      [1, 0, 20],
      [2, 20, 40],
      [3, 40, 60],
      [4, 60, 80],
      [5, 80, null],
    ]);
  });

  it('range un taux dans sa classe, borne basse incluse, borne haute exclue (100 % dans la dernière)', () => {
    const niveau = (taux: number): number => classeRetention(taux).niveau;
    expect(niveau(0)).toBe(1);
    expect(niveau(19.9)).toBe(1);
    expect(niveau(20)).toBe(2);
    expect(niveau(39.9)).toBe(2);
    expect(niveau(40)).toBe(3);
    expect(niveau(59.9)).toBe(3);
    expect(niveau(60)).toBe(4);
    expect(niveau(79.9)).toBe(4);
    expect(niveau(80)).toBe(5);
    expect(niveau(100)).toBe(5);
  });

  it('renvoie la classe de l’échelle elle-même (même objet pour la légende et la cellule)', () => {
    expect(classeRetention(50)).toBe(CLASSES_RETENTION[2]);
  });

  for (const taux of [-0.1, 100.1, Number.NaN, Number.POSITIVE_INFINITY]) {
    it(`refuse un taux hors de [0, 100] : ${taux}`, () => {
      expect(() => classeRetention(taux)).toThrowError(/hors de \[0, 100\]/);
    });
  }
});
