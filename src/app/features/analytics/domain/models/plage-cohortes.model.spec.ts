import { Mois } from './mois.model';
import {
  MOIS_MAX,
  MOIS_PAR_DEFAUT,
  PREMIER_MOIS,
  PlageCohortes,
  memePlage,
  moisDeLaPlage,
  nombreDeMois,
  plageDesDerniersMois,
  validerPlage,
} from './plage-cohortes.model';

const mois = (annee: number, numero: number): Mois => ({ annee, numero });
const DECEMBRE_2026 = mois(2026, 12);

describe('Plage de cohortes (bornes du serveur, PlageCohortes de l’ADR 0006)', () => {
  it('reprend les bornes du serveur : 24 mois au plus, 12 par défaut, pas avant janvier 2000', () => {
    expect(MOIS_MAX).toBe(24);
    expect(MOIS_PAR_DEFAUT).toBe(12);
    expect(PREMIER_MOIS).toEqual(mois(2000, 1));
  });

  describe('validerPlage (saisie de l’écran, avant tout envoi)', () => {
    it('accepte une plage écrite AAAA-MM, dans l’ordre, jusqu’au mois en cours compris', () => {
      expect(validerPlage('2026-01', '2026-12', DECEMBRE_2026)).toEqual({
        valide: true,
        plage: { depuis: mois(2026, 1), jusqua: DECEMBRE_2026 },
      });
    });

    it('accepte un seul mois, et exactement 24 mois', () => {
      expect(validerPlage('2026-12', '2026-12', DECEMBRE_2026).valide).toBeTrue();
      expect(validerPlage('2025-01', '2026-12', DECEMBRE_2026).valide).toBeTrue();
    });

    it('accepte janvier 2000 (premier mois du serveur)', () => {
      expect(validerPlage('2000-01', '2001-12', DECEMBRE_2026).valide).toBeTrue();
    });

    it('un champ vide : le dit pour ce champ, sans autre contrôle', () => {
      expect(validerPlage('', '2026-12', DECEMBRE_2026)).toEqual({ valide: false, erreurs: [{ champ: 'depuis', motif: 'VIDE' }] });
      expect(validerPlage('2026-01', '  ', DECEMBRE_2026)).toEqual({ valide: false, erreurs: [{ champ: 'jusqua', motif: 'VIDE' }] });
    });

    it('un mois mal écrit : le dit pour chaque champ fautif, sans comparer les bornes', () => {
      expect(validerPlage('2026-13', 'déc. 2026', DECEMBRE_2026)).toEqual({
        valide: false,
        erreurs: [{ champ: 'depuis', motif: 'FORMAT' }, { champ: 'jusqua', motif: 'FORMAT' }],
      });
    });

    it('les espaces autour de la saisie sont ignorés (champ texte des navigateurs sans sélecteur de mois)', () => {
      expect(validerPlage(' 2026-01 ', '2026-12\t', DECEMBRE_2026)).toEqual({
        valide: true,
        plage: { depuis: mois(2026, 1), jusqua: DECEMBRE_2026 },
      });
    });

    it('refuse un dernier mois après le mois en cours (une cohorte future n’existe pas)', () => {
      expect(validerPlage('2026-06', '2027-01', DECEMBRE_2026)).toEqual({
        valide: false,
        erreurs: [{ champ: 'jusqua', motif: 'APRES_MOIS_COURANT' }],
      });
    });

    it('refuse un premier mois qui suit le dernier', () => {
      expect(validerPlage('2026-07', '2026-06', DECEMBRE_2026)).toEqual({
        valide: false,
        erreurs: [{ champ: 'depuis', motif: 'ORDRE' }],
      });
    });

    it('refuse un premier mois avant janvier 2000', () => {
      expect(validerPlage('1999-12', '2000-06', DECEMBRE_2026)).toEqual({
        valide: false,
        erreurs: [{ champ: 'depuis', motif: 'AVANT_PREMIER_MOIS' }],
      });
    });

    it('refuse plus de 24 mois (25 mois : refusée)', () => {
      expect(validerPlage('2024-12', '2026-12', DECEMBRE_2026)).toEqual({
        valide: false,
        erreurs: [{ champ: 'depuis', motif: 'TROP_LONGUE' }],
      });
    });

    it('cumule les refus de bornes qui portent sur des champs différents', () => {
      expect(validerPlage('2027-03', '2027-02', DECEMBRE_2026)).toEqual({
        valide: false,
        erreurs: [{ champ: 'jusqua', motif: 'APRES_MOIS_COURANT' }, { champ: 'depuis', motif: 'ORDRE' }],
      });
    });

    it('un premier mois ancien ET une plage trop longue : un seul refus par champ (le plus parlant, avant 2000)', () => {
      expect(validerPlage('1990-01', '2026-12', DECEMBRE_2026)).toEqual({
        valide: false,
        erreurs: [{ champ: 'depuis', motif: 'AVANT_PREMIER_MOIS' }],
      });
    });
  });

  it('plage des n derniers mois, mois en cours compris', () => {
    expect(plageDesDerniersMois(12, DECEMBRE_2026)).toEqual({ depuis: mois(2026, 1), jusqua: DECEMBRE_2026 });
    expect(plageDesDerniersMois(6, mois(2026, 3))).toEqual({ depuis: mois(2025, 10), jusqua: mois(2026, 3) });
    expect(plageDesDerniersMois(1, mois(2026, 3))).toEqual({ depuis: mois(2026, 3), jusqua: mois(2026, 3) });
    expect(plageDesDerniersMois(24, DECEMBRE_2026)).toEqual({ depuis: mois(2025, 1), jusqua: DECEMBRE_2026 });
  });

  it('plage des n derniers mois : jamais avant janvier 2000, jamais plus de 24 mois', () => {
    expect(plageDesDerniersMois(12, mois(2000, 6))).toEqual({ depuis: mois(2000, 1), jusqua: mois(2000, 6) });
    expect(() => plageDesDerniersMois(25, DECEMBRE_2026)).toThrowError(/1 à 24/);
    expect(() => plageDesDerniersMois(0, DECEMBRE_2026)).toThrowError(/1 à 24/);
    expect(() => plageDesDerniersMois(2.5, DECEMBRE_2026)).toThrowError(/1 à 24/);
  });

  it('nombre de mois d’une plage, bornes comprises, et ses mois dans l’ordre', () => {
    const plage: PlageCohortes = { depuis: mois(2025, 11), jusqua: mois(2026, 2) };
    expect(nombreDeMois(plage)).toBe(4);
    expect(moisDeLaPlage(plage)).toEqual([mois(2025, 11), mois(2025, 12), mois(2026, 1), mois(2026, 2)]);
    expect(nombreDeMois({ depuis: mois(2026, 2), jusqua: mois(2026, 2) })).toBe(1);
    expect(moisDeLaPlage({ depuis: mois(2026, 2), jusqua: mois(2026, 2) })).toEqual([mois(2026, 2)]);
  });

  it('deux plages sont égales si leurs deux bornes le sont', () => {
    const a: PlageCohortes = { depuis: mois(2026, 1), jusqua: mois(2026, 12) };
    expect(memePlage(a, { depuis: mois(2026, 1), jusqua: mois(2026, 12) })).toBeTrue();
    expect(memePlage(a, { depuis: mois(2026, 2), jusqua: mois(2026, 12) })).toBeFalse();
    expect(memePlage(a, { depuis: mois(2026, 1), jusqua: mois(2026, 11) })).toBeFalse();
  });
});
