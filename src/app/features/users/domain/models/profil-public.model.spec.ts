import { unProfilPublic } from '../../testing/donnees';
import { libelleNote, servicesDisponiblesDabord } from './profil-public.model';

const lisible = (texte: string): string => texte.replace(/\s+/g, ' ');

describe('Profil public d’un prestataire (administration)', () => {
  it('écrit la note moyenne à la française, avec le nombre d’avis', () => {
    expect(lisible(libelleNote(unProfilPublic({ noteMoyenne: 4.46, nbEvaluations: 12 })))).toBe('4,5 / 5 (12 avis)');
    expect(lisible(libelleNote(unProfilPublic({ noteMoyenne: 5, nbEvaluations: 1 })))).toBe('5 / 5 (1 avis)');
  });

  it('dit qu’un prestataire n’est pas encore noté, plutôt que d’afficher 0', () => {
    expect(libelleNote(unProfilPublic({ noteMoyenne: null, nbEvaluations: 0 }))).toBe('Pas encore noté');
    expect(libelleNote(unProfilPublic({ noteMoyenne: 4, nbEvaluations: 0 }))).toBe('Pas encore noté');
  });

  it('liste les services disponibles avant les autres, sans changer leur ordre relatif', () => {
    const profil = unProfilPublic({
      services: [
        { id: 's1', categorie: 'PLOMBERIE', titre: 'Fuites', tarif: 5000, disponible: false },
        { id: 's2', categorie: 'PEINTURE', titre: 'Murs', tarif: null, disponible: true },
        { id: 's3', categorie: 'AUTRE', titre: 'Divers', tarif: 2000, disponible: false },
        { id: 's4', categorie: 'MENAGE', titre: 'Ménage', tarif: 3000, disponible: true },
      ],
    });
    expect(servicesDisponiblesDabord(profil).map((s) => s.id)).toEqual(['s2', 's4', 's1', 's3']);
  });
});
