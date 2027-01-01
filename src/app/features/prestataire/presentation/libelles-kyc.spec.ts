import { EN_CHARGEMENT, etatErreur, etatPret } from '../../../shared/etat/etat-chargement';
import { STATUTS_KYC } from '../../../shared/kyc/statut-kyc';
import { EchecKyc, NatureEchecKyc } from '../domain/models/echec-kyc.model';
import { EchecPiece } from '../domain/models/piece-identite.model';
import {
  annonceEnvoiReussi,
  annonceRefusEnvoi,
  dateEnLettres,
  descriptionStatut,
  echecDossier,
  echecEnvoi,
  echecPiece,
  iconeStatut,
  lienTuile,
  progressionEnvoi,
  resumeTuile,
  tailleFichier,
  titreStatut,
  tonStatut,
} from './libelles-kyc';
import { MOTIF_REFUS, unDossierEnAttente, unDossierKyc, unDossierRefuse, unDossierValide } from '../testing/donnees';

describe('Libellés de la vérification d’identité', () => {
  it('écrit une date en toutes lettres, à l’heure locale, avec « 1er » pour le premier du mois', () => {
    expect(dateEnLettres(new Date(2026, 11, 24, 9, 15))).toBe('24 décembre 2026');
    expect(dateEnLettres(new Date(2027, 0, 1, 0, 0))).toBe('1er janvier 2027');
    expect(dateEnLettres(new Date(2027, 7, 31, 23, 59))).toBe('31 août 2027');
  });

  describe('statut', () => {
    it('nomme chaque statut comme le mobile', () => {
      expect(STATUTS_KYC.map(titreStatut)).toEqual([
        'Identité non vérifiée', 'Vérification en cours', 'Identité vérifiée', 'Pièce refusée',
      ]);
    });

    it('donne un ton et une icône à chaque statut', () => {
      expect(STATUTS_KYC.map(tonStatut)).toEqual(['attention', 'attention', 'succes', 'danger']);
      expect(STATUTS_KYC.map(iconeStatut)).toEqual(['gpp_maybe', 'hourglass_top', 'verified_user', 'gpp_bad']);
    });

    it('explique ce que le statut signifie, avec ses dates', () => {
      expect(descriptionStatut(unDossierKyc())).toBe(
        'Envoyez une photo ou un scan de votre carte nationale d’identité pour faire vérifier votre identité.',
      );
      expect(descriptionStatut(unDossierEnAttente())).toBe(
        'Votre pièce, envoyée le 24 décembre 2026, est en cours d’examen. Vous recevrez une notification dès la décision.',
      );
      expect(descriptionStatut(unDossierValide())).toBe(
        'Votre identité a été vérifiée le 25 décembre 2026 : le badge « Identité vérifiée » figure sur votre profil.',
      );
      expect(descriptionStatut(unDossierRefuse())).toBe(
        'Votre pièce a été refusée le 25 décembre 2026. Envoyez-en une nouvelle en tenant compte du motif.',
      );
    });

    it('ne cite le motif d’un refus nulle part ailleurs que dans son encadré (il est affiché tel quel)', () => {
      expect(descriptionStatut(unDossierRefuse())).not.toContain(MOTIF_REFUS);
    });
  });

  describe('tuile du profil', () => {
    it('résume le statut comme le mobile, et dit quand il est indisponible', () => {
      expect(resumeTuile(EN_CHARGEMENT)).toBe('Chargement du statut…');
      expect(resumeTuile(etatErreur('x'))).toBe('Statut indisponible pour l’instant');
      expect(resumeTuile(etatPret(unDossierKyc()))).toBe('À faire : envoyez votre pièce d’identité');
      expect(resumeTuile(etatPret(unDossierEnAttente()))).toBe('En cours d’examen');
      expect(resumeTuile(etatPret(unDossierValide()))).toBe('Identité vérifiée');
      expect(resumeTuile(etatPret(unDossierRefuse()))).toBe('Pièce refusée : envoyez-en une autre');
    });

    it('propose l’action qui convient au statut', () => {
      expect(lienTuile(etatPret(unDossierKyc()))).toBe('Faire vérifier mon identité');
      expect(lienTuile(etatPret(unDossierRefuse()))).toBe('Envoyer une nouvelle pièce');
      expect(lienTuile(etatPret(unDossierEnAttente()))).toBe('Voir ma vérification');
      expect(lienTuile(etatPret(unDossierValide()))).toBe('Voir ma vérification');
      expect(lienTuile(EN_CHARGEMENT)).toBe('Voir ma vérification');
      expect(lienTuile(etatErreur('x'))).toBe('Voir ma vérification');
    });
  });

  it('explique chaque refus du fichier choisi, sans jargon', () => {
    expect(echecPiece(new EchecPiece('VIDE'))).toBe('Ce fichier est vide. Choisissez-en un autre.');
    expect(echecPiece(new EchecPiece('INTROUVABLE'))).toBe('Le fichier n’a pas pu être lu. Réessayez, ou choisissez-en un autre.');
    expect(echecPiece(new EchecPiece('FORMAT_NON_ACCEPTE'))).toBe(
      'Ce format n’est pas accepté (HEIC, WebP, Word…) : choisissez une photo JPEG ou PNG, ou un PDF.',
    );
    expect(echecPiece(new EchecPiece('IMAGE_ILLISIBLE'))).toBe(
      'Cette image n’a pas pu être lue : le fichier est peut-être abîmé. Choisissez-en une autre.',
    );
    expect(echecPiece(new EchecPiece('DEFINITION_TROP_GRANDE', 64))).toBe(
      'Cette photo est en trop haute définition (64 Mpx). Réduisez-la, ou choisissez-en une autre.',
    );
    expect(echecPiece(new EchecPiece('PDF_TROP_VOLUMINEUX'))).toBe(
      'Ce PDF dépasse 5 Mo. Choisissez un fichier plus léger, ou envoyez une photo de votre pièce.',
    );
    expect(echecPiece(new EchecPiece('PHOTO_TROP_VOLUMINEUSE'))).toBe('Même compressée, cette photo dépasse 5 Mo. Choisissez-en une autre.');
  });

  it('explique chaque échec d’envoi ; reprend le motif du serveur pour une pièce refusée ou trop lourde', () => {
    expect(echecEnvoi(new EchecKyc('HORS_LIGNE'))).toBe(
      'Pas de connexion : la pièce n’est pas partie. Vérifiez votre connexion, puis réessayez.',
    );
    expect(echecEnvoi(new EchecKyc('PIECE_REFUSEE', 'Le document est vide'))).toBe('Le document est vide');
    expect(echecEnvoi(new EchecKyc('PIECE_REFUSEE'))).toBe('Le serveur n’accepte pas cette pièce. Choisissez-en une autre.');
    expect(echecEnvoi(new EchecKyc('TROP_VOLUMINEUSE', 'Le document dépasse la taille maximale de 5 Mo')))
      .toBe('Le document dépasse la taille maximale de 5 Mo');
    expect(echecEnvoi(new EchecKyc('TROP_VOLUMINEUSE'))).toBe('Cette pièce dépasse la taille acceptée (5 Mo). Choisissez-en une autre.');
    expect(echecEnvoi(new EchecKyc('SESSION_EXPIREE'))).toBe('Votre session a expiré : reconnectez-vous pour envoyer votre pièce.');
    expect(echecEnvoi(new EchecKyc('ACCES_REFUSE'))).toBe('La vérification d’identité est réservée aux comptes prestataires actifs.');
    expect(echecEnvoi(new EchecKyc('INCONNUE'))).toBe('L’envoi n’a pas abouti. Réessayez dans un instant.');
    expect(echecEnvoi(new EchecKyc('CONFLIT', 'Examen en cours'))).toBe('L’envoi n’a pas abouti. Réessayez dans un instant.');
  });

  it('titre et explique chaque échec de lecture du dossier, et dit quand réessayer', () => {
    expect(echecDossier('HORS_LIGNE')).toEqual({
      titre: 'Pas de connexion', message: 'Vérifiez votre connexion, puis réessayez.', peutReessayer: true,
    });
    expect(echecDossier('SESSION_EXPIREE')).toEqual({
      titre: 'Session expirée', message: 'Reconnectez-vous pour consulter votre vérification d’identité.', peutReessayer: false,
    });
    expect(echecDossier('ACCES_REFUSE')).toEqual({
      titre: 'Réservé aux prestataires', message: 'La vérification d’identité concerne les comptes prestataires actifs.',
      peutReessayer: false,
    });
    const inconnu = {
      titre: 'Chargement impossible', message: 'Votre dossier n’a pas pu être chargé. Réessayez dans un instant.', peutReessayer: true,
    };
    for (const nature of ['INCONNUE', 'CONFLIT', 'PIECE_REFUSEE', 'TROP_VOLUMINEUSE'] as NatureEchecKyc[]) {
      expect(echecDossier(nature)).withContext(nature).toEqual(inconnu);
    }
  });

  it('annonce l’issue d’un envoi', () => {
    expect(annonceEnvoiReussi()).toBe('Pièce envoyée : elle sera examinée par l’équipe Kartier.');
    expect(annonceRefusEnvoi('Votre identité est déjà vérifiée')).toBe('Votre identité est déjà vérifiée');
    expect(annonceRefusEnvoi(null)).toBe('Votre dossier a changé entre-temps : il est affiché à jour.');
  });

  it('dit la progression de l’envoi, en pourcentage arrondi dès qu’elle est connue', () => {
    expect(progressionEnvoi(null)).toBe('Envoi en cours…');
    expect(progressionEnvoi(0)).toBe('Envoi en cours : 0 %');
    expect(progressionEnvoi(0.456)).toBe('Envoi en cours : 46 %');
    expect(progressionEnvoi(1)).toBe('Envoi en cours : 100 %');
  });

  it('écrit la taille d’un fichier en Ko puis en Mo, à la française', () => {
    expect(tailleFichier(0)).toBe('1 Ko');
    expect(tailleFichier(250 * 1024)).toBe('250 Ko');
    expect(tailleFichier(1023 * 1024)).toBe('1023 Ko');
    expect(tailleFichier(1024 * 1024)).toBe('1 Mo');
    expect(tailleFichier(Math.round(1.24 * 1024 * 1024))).toBe('1,2 Mo');
    expect(tailleFichier(5 * 1024 * 1024)).toBe('5 Mo');
  });
});
