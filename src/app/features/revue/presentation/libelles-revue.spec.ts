import {
  annonceNotation,
  autrePartie,
  echecLecture,
  erreurSaisie,
  libelleEtoile,
  noteLue,
  noteSur5,
  qualificatif,
} from './libelles-revue';

describe('Libellés de la revue (mêmes textes que le client mobile)', () => {
  it('désigne l’autre partie selon le rôle du lecteur', () => {
    expect(autrePartie('CLIENT')).toBe('votre prestataire');
    expect(autrePartie('PRESTATAIRE')).toBe('votre client');
  });

  it('qualifie chaque note', () => {
    expect([1, 2, 3, 4, 5].map(qualificatif)).toEqual(['Très mauvais', 'Mauvais', 'Correct', 'Bien', 'Excellent']);
  });

  it('nomme chaque étoile du sélecteur pour les lecteurs d’écran', () => {
    expect(libelleEtoile(1)).toBe('1 étoile sur 5 : Très mauvais');
    expect(libelleEtoile(2)).toBe('2 étoiles sur 5 : Mauvais');
    expect(libelleEtoile(5)).toBe('5 étoiles sur 5 : Excellent');
  });

  it('écrit une note sur 5, pour la vue et pour la voix', () => {
    expect(noteSur5(4)).toBe('4/5');
    expect(noteLue(4)).toBe('4 sur 5');
  });

  it('explique chaque erreur de saisie', () => {
    expect(erreurSaisie('NOTE_ABSENTE')).toBe('Choisissez une note de 1 à 5 étoiles.');
    expect(erreurSaisie('NOTE_HORS_BORNES')).toBe('Choisissez une note de 1 à 5 étoiles.');
    expect(erreurSaisie('COMMENTAIRE_TROP_LONG')).toBe('Votre commentaire dépasse 500 caractères.');
  });

  describe('annonce après une note', () => {
    it('rien avant toute note', () => {
      expect(annonceNotation(null)).toBeNull();
    });

    it('succès', () => {
      expect(annonceNotation({ issue: 'enregistree' })).toEqual({ message: 'Votre note est envoyée.', ton: 'succes' });
    });

    it('refus du serveur : son motif, ou une explication par défaut', () => {
      expect(annonceNotation({ issue: 'refusee', motif: 'Vous avez déjà évalué cette demande' }))
        .toEqual({ message: 'Vous avez déjà évalué cette demande', ton: 'attention' });
      expect(annonceNotation({ issue: 'refusee', motif: null })).toEqual({
        message: 'Votre note n’a pas été enregistrée : l’évaluation de cette demande a changé.',
        ton: 'attention',
      });
    });

    it('échecs : ce qui s’est passé, jamais un texte technique', () => {
      const message = (cause: 'HORS_LIGNE' | 'SAISIE_REFUSEE' | 'INACCESSIBLE' | 'INCONNUE', motif: string | null = null) =>
        annonceNotation({ issue: 'echouee', cause, motif });
      expect(message('HORS_LIGNE')).toEqual({
        message: 'Serveur injoignable : votre note n’a pas été envoyée. Vérifiez votre connexion, puis réessayez.',
        ton: 'danger',
      });
      expect(message('SAISIE_REFUSEE', 'La note doit être comprise entre 1 et 5'))
        .toEqual({ message: 'La note doit être comprise entre 1 et 5', ton: 'danger' });
      expect(message('SAISIE_REFUSEE')).toEqual({ message: 'Votre note n’a pas été acceptée. Vérifiez-la, puis réessayez.', ton: 'danger' });
      expect(message('INACCESSIBLE', 'ignoré')).toEqual({
        message: 'Cette demande ne vous est plus accessible : votre note n’a pas été envoyée.',
        ton: 'danger',
      });
      expect(message('INCONNUE', 'ignoré')).toEqual({ message: 'Votre note n’a pas pu être envoyée. Réessayez dans un instant.', ton: 'danger' });
    });
  });

  it('explique un échec de lecture', () => {
    expect(echecLecture('HORS_LIGNE')).toEqual({ titre: 'Serveur injoignable', message: 'Vérifiez votre connexion, puis réessayez.' });
    expect(echecLecture('INTROUVABLE')).toEqual({
      titre: 'Évaluation indisponible',
      message: 'Cette demande est introuvable, ou ne vous concerne pas.',
    });
    expect(echecLecture('INCONNUE')).toEqual({
      titre: 'Évaluation indisponible',
      message: 'L’évaluation n’a pas pu être chargée. Réessayez dans un instant.',
    });
  });
});
