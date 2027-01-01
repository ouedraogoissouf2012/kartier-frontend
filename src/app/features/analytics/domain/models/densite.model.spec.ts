import { NOMBRE_TEINTES, classeDe, echelleDensite } from './densite.model';

describe('Échelle de densité', () => {
  const bornes = (maximum: number): string[] =>
    echelleDensite(maximum).classes.map((c) => `${c.min}-${c.max}:t${c.teinte}`);

  it('sans aucune demande : la seule classe « zéro », sans teinte', () => {
    expect(bornes(0)).toEqual(['0-0:t0']);
  });

  it('commence toujours par la classe « zéro » (un quartier sans demande est une information)', () => {
    for (const maximum of [1, 3, 7, 100]) {
      expect(echelleDensite(maximum).classes[0]).withContext(String(maximum)).toEqual({ min: 0, max: 0, teinte: 0 });
    }
  });

  it('peu de demandes : une classe par valeur, teintes réparties du plus clair au plus foncé', () => {
    expect(bornes(1)).toEqual(['0-0:t0', '1-1:t4']);
    expect(bornes(2)).toEqual(['0-0:t0', '1-1:t1', '2-2:t4']);
    expect(bornes(3)).toEqual(['0-0:t0', '1-1:t1', '2-2:t3', '3-3:t4']);
    expect(bornes(4)).toEqual(['0-0:t0', '1-1:t1', '2-2:t2', '3-3:t3', '4-4:t4']);
  });

  it('au-delà : quatre classes au plus, de même largeur entière, la dernière bornée par le maximum', () => {
    expect(bornes(8)).toEqual(['0-0:t0', '1-2:t1', '3-4:t2', '5-6:t3', '7-8:t4']);
    expect(bornes(10)).toEqual(['0-0:t0', '1-3:t1', '4-6:t2', '7-9:t3', '10-10:t4']);
    expect(bornes(100)).toEqual(['0-0:t0', '1-25:t1', '26-50:t2', '51-75:t3', '76-100:t4']);
  });

  it('ne crée jamais de classe vide : 5 et 9 n’en donnent que trois', () => {
    expect(bornes(5)).toEqual(['0-0:t0', '1-2:t1', '3-4:t3', '5-5:t4']);
    expect(bornes(9)).toEqual(['0-0:t0', '1-3:t1', '4-6:t3', '7-9:t4']);
  });

  it('les classes se suivent sans trou ni chevauchement, de 0 au maximum', () => {
    for (let maximum = 0; maximum <= 60; maximum += 1) {
      const classes = echelleDensite(maximum).classes;
      expect(classes[classes.length - 1].max).withContext(`maximum ${maximum}`).toBe(maximum);
      classes.forEach((c, i) => {
        expect(c.min).withContext(`maximum ${maximum}`).toBeLessThanOrEqual(c.max);
        if (i > 0) {
          expect(c.min).withContext(`maximum ${maximum}`).toBe(classes[i - 1].max + 1);
          expect(c.teinte).withContext(`maximum ${maximum}`).toBeGreaterThan(classes[i - 1].teinte);
        }
      });
      expect(classes.length).withContext(`maximum ${maximum}`).toBeLessThanOrEqual(NOMBRE_TEINTES + 1);
      if (maximum > 0) {
        expect(classes[classes.length - 1].teinte).withContext(`maximum ${maximum}`).toBe(NOMBRE_TEINTES);
      }
    }
  });

  it('refuse un maximum négatif ou non entier (erreur de programmation, jamais une donnée du serveur)', () => {
    expect(() => echelleDensite(-1)).toThrowError(/maximum/);
    expect(() => echelleDensite(2.5)).toThrowError(/maximum/);
    expect(() => echelleDensite(Number.NaN)).toThrowError(/maximum/);
  });

  it('range un nombre de demandes dans sa classe, bornes comprises', () => {
    const echelle = echelleDensite(8);
    expect(classeDe(0, echelle).teinte).toBe(0);
    expect(classeDe(1, echelle).teinte).toBe(1);
    expect(classeDe(2, echelle).teinte).toBe(1);
    expect(classeDe(3, echelle).teinte).toBe(2);
    expect(classeDe(6, echelle).teinte).toBe(3);
    expect(classeDe(7, echelle).teinte).toBe(4);
    expect(classeDe(8, echelle).teinte).toBe(4);
  });

  it('refuse un nombre hors de l’échelle (elle est calculée sur le maximum affiché)', () => {
    expect(() => classeDe(9, echelleDensite(8))).toThrowError(/hors de l’échelle/);
    expect(() => classeDe(-1, echelleDensite(8))).toThrowError(/hors de l’échelle/);
  });
});
