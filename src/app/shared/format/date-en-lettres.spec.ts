import { dateEnLettres } from './date-en-lettres';

describe('dateEnLettres', () => {
  const MAINTENANT = new Date(2026, 11, 26, 10, 0, 0);

  it('écrit le jour, le mois en toutes lettres et l’heure (« 28 décembre à 14:30 »)', () => {
    expect(dateEnLettres(new Date(2026, 11, 28, 14, 30), MAINTENANT)).toBe('28 décembre à 14:30');
  });

  it('écrit « 1er » pour le premier du mois', () => {
    expect(dateEnLettres(new Date(2026, 6, 1, 8, 0), MAINTENANT)).toBe('1er juillet à 08:00');
    expect(dateEnLettres(new Date(2026, 6, 2, 8, 0), MAINTENANT)).toBe('2 juillet à 08:00');
  });

  it('complète heures et minutes à deux chiffres', () => {
    expect(dateEnLettres(new Date(2026, 2, 9, 7, 5), MAINTENANT)).toBe('9 mars à 07:05');
    expect(dateEnLettres(new Date(2026, 2, 9, 0, 0), MAINTENANT)).toBe('9 mars à 00:00');
    expect(dateEnLettres(new Date(2026, 2, 9, 23, 59), MAINTENANT)).toBe('9 mars à 23:59');
  });

  it('nomme chacun des douze mois', () => {
    const mois = Array.from({ length: 12 }, (_, m) => dateEnLettres(new Date(2026, m, 15, 12, 0), MAINTENANT).split(' ')[1]);
    expect(mois).toEqual([
      'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
      'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
    ]);
  });

  it('écrit l’année seulement quand ce n’est pas celle de maintenant', () => {
    expect(dateEnLettres(new Date(2027, 0, 2, 9, 0), MAINTENANT)).toBe('2 janvier 2027 à 09:00');
    expect(dateEnLettres(new Date(2025, 11, 31, 23, 59), MAINTENANT)).toBe('31 décembre 2025 à 23:59');
    expect(dateEnLettres(new Date(2026, 0, 1, 0, 0), MAINTENANT)).toBe('1er janvier à 00:00');
  });
});
