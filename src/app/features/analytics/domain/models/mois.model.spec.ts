import { comparerMois, decalerMois, ecartMois, ecrireMois, lireMois, memeMois, moisDe } from './mois.model';

describe('Mois (mois civil des cohortes, écrit AAAA-MM comme dans l’API)', () => {
  describe('lireMois', () => {
    it('lit exactement AAAA-MM (quatre chiffres, un tiret, deux chiffres de 01 à 12)', () => {
      expect(lireMois('2026-01')).toEqual({ annee: 2026, numero: 1 });
      expect(lireMois('2026-12')).toEqual({ annee: 2026, numero: 12 });
      expect(lireMois('1999-07')).toEqual({ annee: 1999, numero: 7 });
    });

    // Mêmes refus que le serveur (`PlageCohortes.lireMois`, AdminAnalyticsControllerTest), plus les mois impossibles.
    for (const texte of ['', ' ', '2026-1', '2026-13', '2026-00', '2026/08', '202608', '2026-08-01', '+2026-08', 'août',
      '2026-08<script>', ' 2026-08', '2026-08 ', '２０２６-０８', '26-08']) {
      it(`refuse « ${texte} »`, () => {
        expect(lireMois(texte)).toBeNull();
      });
    }
  });

  it('écrit un mois en AAAA-MM, sur quatre et deux chiffres', () => {
    expect(ecrireMois({ annee: 2026, numero: 3 })).toBe('2026-03');
    expect(ecrireMois({ annee: 2026, numero: 11 })).toBe('2026-11');
    expect(ecrireMois({ annee: 987, numero: 1 })).toBe('0987-01');
  });

  it('compare deux mois dans l’ordre du calendrier (année, puis mois)', () => {
    expect(comparerMois({ annee: 2026, numero: 1 }, { annee: 2025, numero: 12 })).toBeGreaterThan(0);
    expect(comparerMois({ annee: 2025, numero: 12 }, { annee: 2026, numero: 1 })).toBeLessThan(0);
    expect(comparerMois({ annee: 2026, numero: 3 }, { annee: 2026, numero: 4 })).toBeLessThan(0);
    expect(comparerMois({ annee: 2026, numero: 4 }, { annee: 2026, numero: 3 })).toBeGreaterThan(0);
    expect(comparerMois({ annee: 2026, numero: 4 }, { annee: 2026, numero: 4 })).toBe(0);
    expect(memeMois({ annee: 2026, numero: 4 }, { annee: 2026, numero: 4 })).toBeTrue();
    expect(memeMois({ annee: 2026, numero: 4 }, { annee: 2025, numero: 4 })).toBeFalse();
    expect(memeMois({ annee: 2026, numero: 4 }, { annee: 2026, numero: 5 })).toBeFalse();
  });

  it('décale d’un nombre de mois, en passant d’une année à l’autre', () => {
    expect(decalerMois({ annee: 2026, numero: 12 }, 1)).toEqual({ annee: 2027, numero: 1 });
    expect(decalerMois({ annee: 2026, numero: 1 }, -1)).toEqual({ annee: 2025, numero: 12 });
    expect(decalerMois({ annee: 2026, numero: 12 }, -11)).toEqual({ annee: 2026, numero: 1 });
    expect(decalerMois({ annee: 2026, numero: 12 }, -23)).toEqual({ annee: 2025, numero: 1 });
    expect(decalerMois({ annee: 2026, numero: 6 }, 0)).toEqual({ annee: 2026, numero: 6 });
    expect(decalerMois({ annee: 2026, numero: 6 }, 30)).toEqual({ annee: 2028, numero: 12 });
  });

  it('compte les mois d’un mois à un autre (négatif si le second précède le premier)', () => {
    expect(ecartMois({ annee: 2026, numero: 1 }, { annee: 2026, numero: 12 })).toBe(11);
    expect(ecartMois({ annee: 2025, numero: 1 }, { annee: 2026, numero: 12 })).toBe(23);
    expect(ecartMois({ annee: 2026, numero: 5 }, { annee: 2026, numero: 5 })).toBe(0);
    expect(ecartMois({ annee: 2026, numero: 5 }, { annee: 2026, numero: 2 })).toBe(-3);
  });

  it('donne le mois d’une date, à l’heure locale (celle des dates du serveur)', () => {
    expect(moisDe(new Date(2026, 11, 31, 23, 59, 59))).toEqual({ annee: 2026, numero: 12 });
    expect(moisDe(new Date(2027, 0, 1, 0, 0, 0))).toEqual({ annee: 2027, numero: 1 });
  });
});
