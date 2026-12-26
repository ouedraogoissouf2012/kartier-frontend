import {
  COMMENTAIRE_LONGUEUR_MAX,
  NOTES_POSSIBLES,
  NOTE_MAX,
  NOTE_MIN,
  erreurCommentaire,
  erreurNote,
  longueurEnvoyee,
  validerSaisie,
} from './saisie-revue.model';

describe('Saisie d’une revue (règles du serveur)', () => {
  it('reprend les bornes du serveur : note de 1 à 5, commentaire de 500 caractères au plus', () => {
    expect(NOTE_MIN).toBe(1);
    expect(NOTE_MAX).toBe(5);
    expect(COMMENTAIRE_LONGUEUR_MAX).toBe(500);
    expect(NOTES_POSSIBLES).toEqual([1, 2, 3, 4, 5]);
  });

  describe('note', () => {
    it('est obligatoire', () => {
      expect(erreurNote(null)).toBe('NOTE_ABSENTE');
      expect(erreurNote(undefined)).toBe('NOTE_ABSENTE');
    });

    it('accepte chaque note entière de 1 à 5, bornes comprises', () => {
      for (const note of [1, 2, 3, 4, 5]) {
        expect(erreurNote(note)).withContext(`note ${note}`).toBeNull();
      }
    });

    it('refuse une note hors bornes ou non entière', () => {
      for (const note of [0, 6, -1, 2.5, Number.NaN, Number.POSITIVE_INFINITY]) {
        expect(erreurNote(note)).withContext(`note ${note}`).toBe('NOTE_HORS_BORNES');
      }
    });
  });

  describe('commentaire', () => {
    it('est facultatif', () => {
      expect(erreurCommentaire('')).toBeNull();
      expect(erreurCommentaire('   ')).toBeNull();
    });

    it('accepte exactement 500 caractères et refuse 501', () => {
      expect(erreurCommentaire('a'.repeat(500))).toBeNull();
      expect(erreurCommentaire('a'.repeat(501))).toBe('COMMENTAIRE_TROP_LONG');
    });

    it('se mesure sans ses espaces de bord : c’est le texte envoyé au serveur', () => {
      const texte = `  \n${'a'.repeat(500)}\t  `;
      expect(longueurEnvoyee(texte)).toBe(500);
      expect(erreurCommentaire(texte)).toBeNull();
      expect(longueurEnvoyee('  é  ')).toBe(1);
    });
  });

  describe('validerSaisie', () => {
    it('construit la saisie à envoyer, commentaire sans ses espaces de bord', () => {
      expect(validerSaisie(4, '  Travail soigné  ')).toEqual(jasmine.objectContaining({ note: 4, commentaire: 'Travail soigné' }));
    });

    it('n’envoie pas de commentaire vide ou blanc', () => {
      expect(validerSaisie(5, '')?.commentaire).toBeNull();
      expect(validerSaisie(5, ' \n\t ')?.commentaire).toBeNull();
    });

    it('garde les sauts de ligne intérieurs du commentaire', () => {
      expect(validerSaisie(3, 'Ponctuel.\nTrès propre.')?.commentaire).toBe('Ponctuel.\nTrès propre.');
    });

    it('ne construit rien d’une saisie que le serveur refuserait', () => {
      expect(validerSaisie(null, 'Bien')).toBeNull();
      expect(validerSaisie(0, '')).toBeNull();
      expect(validerSaisie(6, '')).toBeNull();
      expect(validerSaisie(4, 'a'.repeat(501))).toBeNull();
    });
  });
});
