import {
  dateHeure,
  formatNombre,
  formatTaux,
  jour,
  libelleMois,
  libelleMoisDe,
  majuscule,
  precisionMotif,
  texteFraicheur,
} from './format-analytics';

/** Les espaces insécables d'`Intl` (U+00A0, U+202F) comptent comme des espaces dans ces comparaisons. */
const n = (texte: string): string => texte.replace(/\s/g, ' ');

describe('Formats des statistiques d’administration (français, sans LOCALE_ID : Intl explicite)', () => {
  it('nombres groupés à la française', () => {
    expect(n(formatNombre(0))).toBe('0');
    expect(n(formatNombre(1234567))).toBe('1 234 567');
  });

  it('taux au dixième, virgule décimale, espace fine insécable avant « % » (jamais coupé en fin de ligne)', () => {
    const fine = String.fromCharCode(0x202f);
    expect(formatTaux(50)).toBe(`50,0${fine}%`);
    expect(formatTaux(8.3)).toBe(`8,3${fine}%`);
    expect(formatTaux(0)).toBe(`0,0${fine}%`);
    expect(formatTaux(100)).toBe(`100,0${fine}%`);
  });

  it('dates et heures locales du serveur', () => {
    const date = new Date(2026, 0, 5, 9, 7, 30);
    expect(jour(date)).toBe('05/01/2026');
    expect(dateHeure(date)).toBe('05/01/2026 à 09:07');
  });

  it('fraîcheur d’un calcul servi par le cache : prochaine mise à jour le même jour ou un autre jour', () => {
    expect(texteFraicheur(new Date(2026, 11, 25, 10, 0), new Date(2026, 11, 25, 11, 0))).toBe(
      'Calculée le 25/12/2026 à 10:00 · mise à jour au plus tôt à 11:00',
    );
    expect(texteFraicheur(new Date(2026, 11, 25, 23, 30), new Date(2026, 11, 26, 0, 30))).toBe(
      'Calculée le 25/12/2026 à 23:30 · mise à jour au plus tôt le 26/12/2026 à 00:30',
    );
  });

  it('mois en toutes lettres, et « de » élidé devant une voyelle (avril, août, octobre)', () => {
    expect(libelleMois({ annee: 2026, numero: 1 })).toBe('janvier 2026');
    expect(libelleMois({ annee: 2026, numero: 8 })).toBe('août 2026');
    expect(libelleMois({ annee: 2026, numero: 12 })).toBe('décembre 2026');
    expect(libelleMoisDe({ annee: 2026, numero: 1 })).toBe('de janvier 2026');
    expect(libelleMoisDe({ annee: 2026, numero: 4 })).toBe('d’avril 2026');
    expect(libelleMoisDe({ annee: 2026, numero: 8 })).toBe('d’août 2026');
    expect(libelleMoisDe({ annee: 2026, numero: 10 })).toBe('d’octobre 2026');
    expect(libelleMoisDe({ annee: 2026, numero: 9 })).toBe('de septembre 2026');
  });

  it('majuscule initiale', () => {
    expect(majuscule('août 2026')).toBe('Août 2026');
    expect(majuscule('')).toBe('');
  });

  describe('precisionMotif (ce que le motif d’un refus ajoute à l’en-tête déjà écrit par la page)', () => {
    it('retire l’en-tête répété par le serveur, avec sa ponctuation, et met une minuscule initiale', () => {
      expect(precisionMotif('Accès refusé', 'Accès refusé')).toBeNull();
      expect(precisionMotif('Accès refusé : compte désactivé', 'Accès refusé')).toBe('compte désactivé');
      expect(precisionMotif('Réservé aux administrateurs', 'Accès refusé')).toBe('réservé aux administrateurs');
    });

    it('rien à préciser : null', () => {
      expect(precisionMotif(null, 'Accès refusé')).toBeNull();
      expect(precisionMotif('   ', 'Accès refusé')).toBeNull();
    });

    it('un motif qui commence par un guillemet garde son texte tel quel', () => {
      expect(precisionMotif('« jusqua » ne peut pas dépasser le mois en cours', 'Période refusée')).toBe(
        '« jusqua » ne peut pas dépasser le mois en cours',
      );
    });

    it('un en-tête avec des caractères spéciaux d’expression régulière est pris littéralement', () => {
      expect(precisionMotif('Refus (x) : motif', 'Refus (x)')).toBe('motif');
      expect(precisionMotif('Refus x : motif', 'Refus (x)')).toBe('refus x : motif');
    });
  });
});
