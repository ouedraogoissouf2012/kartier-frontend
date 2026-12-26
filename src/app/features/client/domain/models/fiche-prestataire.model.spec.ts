import { uneFiche } from '../../testing/donnees';
import { presentationNote } from './fiche-prestataire.model';

describe('Fiche d’un prestataire — note des clients', () => {
  it('présente la moyenne des avis révélés à la française, avec ses étoiles pleines', () => {
    expect(presentationNote(uneFiche({ noteMoyenne: 4.3, nbEvaluations: 3 }))).toEqual({
      valeur: '4,3',
      etoilesPleines: 4,
      libelleAccessible: 'Note moyenne : 4,3 sur 5',
    });
  });

  it('arrondit les étoiles à la plus proche et garde un dixième à la valeur', () => {
    expect(presentationNote(uneFiche({ noteMoyenne: 4.5 })).etoilesPleines).toBe(5);
    expect(presentationNote(uneFiche({ noteMoyenne: 4.46 })).valeur).toBe('4,5');
    expect(presentationNote(uneFiche({ noteMoyenne: 5 })).valeur).toBe('5,0');
  });

  it('dit « pas encore de note » sans avis révélé, plutôt que 0', () => {
    const attendu = { valeur: '—', etoilesPleines: 0, libelleAccessible: 'Pas encore de note' };
    expect(presentationNote(uneFiche({ noteMoyenne: null, nbEvaluations: 0 }))).toEqual(attendu);
    expect(presentationNote(uneFiche({ noteMoyenne: 4, nbEvaluations: 0 }))).withContext('moyenne sans avis').toEqual(attendu);
  });

  it('ne dessine jamais plus de 5 étoiles ni moins de 0', () => {
    expect(presentationNote(uneFiche({ noteMoyenne: 7 })).etoilesPleines).toBe(5);
    expect(presentationNote(uneFiche({ noteMoyenne: -1 })).etoilesPleines).toBe(0);
  });
});
