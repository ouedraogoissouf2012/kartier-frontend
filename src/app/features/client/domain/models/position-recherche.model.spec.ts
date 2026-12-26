import { CENTRE_ABIDJAN } from '../../../../shared/geo/coordonnees';
import { libellePosition, messagePositionIndisponible } from './position-recherche.model';

describe('Position de recherche', () => {
  it('dit d’où vient le point de recherche, et qu’une position approchée l’est', () => {
    expect(libellePosition({ statut: 'localisation' })).toBe('Localisation en cours…');
    expect(libellePosition({ statut: 'indisponible', raison: 'refusee' })).toBe('Position inconnue');
    expect(libellePosition({ statut: 'connue', coordonnees: { latitude: 5.36, longitude: -3.98 }, source: 'appareil' }))
      .toBe('Autour de vous');
    expect(libellePosition({ statut: 'connue', coordonnees: CENTRE_ABIDJAN, source: 'centre-abidjan' }))
      .toBe('Autour du centre d’Abidjan (position approchée)');
  });

  it('explique chaque raison d’une position indisponible', () => {
    expect(messagePositionIndisponible('refusee')).toContain('autorisé');
    expect(messagePositionIndisponible('indisponible')).toContain('pas pu être déterminée');
    expect(messagePositionIndisponible('delai')).toContain('trop de temps');
    expect(messagePositionIndisponible('non-supportee')).toContain('ne permet pas');
  });

  it('place le centre d’Abidjan dans la ville (et non à Yaoundé ni au point 0, 0)', () => {
    expect(CENTRE_ABIDJAN.latitude).toBeCloseTo(5.32, 2);
    expect(CENTRE_ABIDJAN.longitude).toBeCloseTo(-4.03, 2);
  });
});
