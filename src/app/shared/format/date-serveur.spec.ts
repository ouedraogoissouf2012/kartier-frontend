import { instantServeur } from './date-serveur';

describe('instantServeur', () => {
  it('lit une date-heure du serveur (sans fuseau) comme une heure locale', () => {
    expect(instantServeur('2026-12-20T10:30:00')).toEqual(new Date(2026, 11, 20, 10, 30, 0, 0));
  });

  it('accepte les fractions de seconde du serveur (microsecondes de PostgreSQL)', () => {
    expect(instantServeur('2026-12-20T10:30:05.123456')).toEqual(new Date(2026, 11, 20, 10, 30, 5, 123));
    expect(instantServeur('2026-12-20T10:30:05.5')).toEqual(new Date(2026, 11, 20, 10, 30, 5, 500));
  });

  it('accepte une heure sans secondes', () => {
    expect(instantServeur('2026-12-20T10:30')).toEqual(new Date(2026, 11, 20, 10, 30, 0, 0));
  });

  it('rend null pour un texte illisible ou une date impossible', () => {
    expect(instantServeur('')).toBeNull();
    expect(instantServeur('20/12/2026')).toBeNull();
    expect(instantServeur('2026-12-20')).toBeNull();
    expect(instantServeur('2026-02-31T10:00:00')).toBeNull();
  });
});
