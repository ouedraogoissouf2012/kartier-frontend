import {
  ESPACE_ADMINISTRATION,
  annonceArrivee,
  echecLecture,
  libelleNonLues,
  messageResultat,
  texteBoiteVide,
  textePastille,
  nomLienNotifications,
} from './libelles-notifications';

describe('Libellés des notifications (alignés sur le client mobile)', () => {
  it('libelleNonLues accorde « non lue » au nombre', () => {
    expect(libelleNonLues(1)).toBe('1 non lue');
    expect(libelleNonLues(2)).toBe('2 non lues');
    expect(libelleNonLues(42)).toBe('42 non lues');
  });

  describe('pastille du menu', () => {
    it('textePastille plafonne l’affichage à 99+, comme la pastille du mobile', () => {
      expect(textePastille(1)).toBe('1');
      expect(textePastille(99)).toBe('99');
      expect(textePastille(100)).toBe('99+');
      expect(textePastille(1500)).toBe('99+');
    });

    it('nomLienNotifications : le nom du lien dit le nombre exact, comme l’infobulle de la cloche du mobile', () => {
      expect(nomLienNotifications(null)).toBe('Notifications');
      expect(nomLienNotifications(0)).toBe('Notifications');
      expect(nomLienNotifications(1)).toBe('Notifications, 1 non lue');
      expect(nomLienNotifications(150)).toBe('Notifications, 150 non lues');
    });
  });

  describe('annonceArrivee (zone d’annonce polie de la coque)', () => {
    it('n’annonce rien au premier nombre connu : le lien le dit déjà', () => {
      expect(annonceArrivee(null, 3)).toBeNull();
    });

    it('n’annonce rien quand le nombre baisse ou ne change pas (lecture, « Tout marquer comme lu »)', () => {
      expect(annonceArrivee(3, 3)).toBeNull();
      expect(annonceArrivee(3, 0)).toBeNull();
      expect(annonceArrivee(5, 2)).toBeNull();
    });

    it('annonce une arrivée, au singulier ou au pluriel, avec le nouveau total', () => {
      expect(annonceArrivee(0, 1)).toBe('Nouvelle notification : 1 non lue.');
      expect(annonceArrivee(2, 3)).toBe('Nouvelle notification : 3 non lues.');
      expect(annonceArrivee(1, 4)).toBe('3 nouvelles notifications : 4 non lues.');
    });
  });

  describe('échec de la lecture de la boîte', () => {
    it('hors ligne : pas de connexion internet', () => {
      expect(echecLecture('HORS_LIGNE')).toEqual({
        titre: 'Pas de connexion internet',
        message: 'Vérifiez votre connexion, puis réessayez.',
      });
    });

    it('service introuvable : indisponible', () => {
      expect(echecLecture('INTROUVABLE')).toEqual({
        titre: 'Notifications indisponibles',
        message: 'Ce service ne répond pas pour le moment.',
      });
    });

    it('autre échec : indisponible pour l’instant', () => {
      expect(echecLecture('INCONNUE')).toEqual({
        titre: 'Notifications indisponibles',
        message: 'Vos notifications n’ont pas pu être chargées. Réessayez dans un instant.',
      });
    });
  });

  describe('messageResultat (annonce d’une action sur la boîte affichée)', () => {
    it('marquage réussi', () => {
      expect(messageResultat({ action: 'marquage', issue: 'reussie' })).toBe('Toutes les notifications sont marquées comme lues.');
    });

    it('marquage échoué, hors ligne ou non', () => {
      expect(messageResultat({ action: 'marquage', issue: 'echouee', nature: 'HORS_LIGNE' })).toBe(
        'Pas de connexion internet : vos notifications n’ont pas été marquées comme lues.',
      );
      for (const nature of ['INTROUVABLE', 'INCONNUE'] as const) {
        expect(messageResultat({ action: 'marquage', issue: 'echouee', nature })).toBe(
          'Vos notifications n’ont pas pu être marquées comme lues. Réessayez dans un instant.',
        );
      }
    });

    it('actualisation échouée, hors ligne ou non ; réussie : rien à annoncer (la liste se met à jour sous les yeux)', () => {
      expect(messageResultat({ action: 'actualisation', issue: 'echouee', nature: 'HORS_LIGNE' })).toBe(
        'Pas de connexion internet : la liste n’a pas pu être actualisée.',
      );
      expect(messageResultat({ action: 'actualisation', issue: 'echouee', nature: 'INCONNUE' })).toBe(
        'La liste n’a pas pu être actualisée. Réessayez dans un instant.',
      );
      expect(messageResultat({ action: 'actualisation', issue: 'reussie' })).toBeNull();
    });
  });

  describe('boîte vide', () => {
    it('client et prestataire : le texte du mobile', () => {
      expect(texteBoiteVide(undefined)).toBe(
        'Vous serez prévenu ici de l’avancement de vos demandes, de vos devis et de vos paiements.',
      );
      expect(texteBoiteVide('autre')).toBe(texteBoiteVide(undefined));
    });

    it('administration : les litiges à concilier ou à trancher', () => {
      expect(texteBoiteVide(ESPACE_ADMINISTRATION)).toBe('Vous serez prévenu ici des litiges à concilier ou à trancher.');
    });
  });
});
