import { EtatChargement } from '../../../shared/etat/etat-chargement';
import { instantServeur } from '../../../shared/format/date-serveur';
import { StatutKyc } from '../../../shared/kyc/statut-kyc';
import { EchecKyc, NatureEchecKyc, peutReessayer } from '../domain/models/echec-kyc.model';
import { EchecPiece, TAILLE_MAX_PIECE_OCTETS } from '../domain/models/piece-identite.model';
import { DossierKyc } from '../domain/models/verification.model';

/**
 * Textes de la vérification d'identité, en un seul endroit pour être relus et testés ; mêmes mots que le client mobile
 * (`LibellesKyc`), adaptés au navigateur (fichier choisi ou déposé plutôt que photo prise).
 */

/** Ton d'un statut ou d'une annonce : il choisit les jetons de couleur et l'icône. */
export type TonKyc = 'succes' | 'attention' | 'danger';

export const TEXTES_KYC = {
  titrePage: 'Vérification d’identité',
  introPage:
    'Kartier vérifie l’identité de chaque prestataire. Une fois votre pièce validée par l’équipe, le badge « Identité '
    + 'vérifiée » apparaît sur votre profil.',
  retourProfil: 'Mon profil',
  chargement: 'Chargement de votre vérification d’identité…',
  surtitreStatut: 'Statut de votre vérification',
  titreMotif: 'Motif du refus',
  titreSection: 'Votre pièce d’identité',
  conseils:
    'Photographiez ou numérisez le recto de votre carte nationale d’identité en entier, à plat et bien éclairée, sans '
    + 'reflet : toutes les informations doivent être lisibles.',
  confidentialite:
    'Seule l’équipe Kartier consulte votre pièce. Kartier n’en garde aucune copie dans votre navigateur et retire des '
    + 'photos leur position et leurs autres métadonnées avant l’envoi ; un PDF est envoyé tel quel.',
  zoneAction: 'Choisir un fichier',
  zoneDepot: 'ou glissez-déposez-le ici',
  zoneFormats: 'Photo JPEG ou PNG, ou PDF de 5 Mo au plus',
  preparation: 'Préparation de la pièce…',
  piecePrete: 'Pièce prête : vérifiez l’aperçu, puis envoyez-la.',
  apercuImage: 'Aperçu de votre pièce d’identité',
  photoPreparee: 'Photo préparée pour l’envoi : position et autres métadonnées retirées.',
  pdfTelQuel: 'Document PDF, envoyé tel quel.',
  retirer: 'Retirer',
  envoyer: 'Envoyer la pièce',
  reessayerEnvoi: 'Réessayer l’envoi',
  reessayer: 'Réessayer',
  progressionAccessible: 'Progression de l’envoi',
  titreTuile: 'Vérification d’identité',
} as const;

const MOIS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
] as const;

/** « 24 décembre 2026 », « 1er janvier 2027 », à l'heure locale du navigateur. */
export function dateEnLettres(instant: Date): string {
  const jour = instant.getDate() === 1 ? '1er' : String(instant.getDate());
  return `${jour} ${MOIS[instant.getMonth()]} ${instant.getFullYear()}`;
}

const TITRES: Readonly<Record<StatutKyc, string>> = {
  NOT_SUBMITTED: 'Identité non vérifiée',
  PENDING: 'Vérification en cours',
  APPROVED: 'Identité vérifiée',
  REJECTED: 'Pièce refusée',
};

const TONS: Readonly<Record<StatutKyc, TonKyc>> = {
  NOT_SUBMITTED: 'attention',
  PENDING: 'attention',
  APPROVED: 'succes',
  REJECTED: 'danger',
};

const ICONES: Readonly<Record<StatutKyc, string>> = {
  NOT_SUBMITTED: 'gpp_maybe',
  PENDING: 'hourglass_top',
  APPROVED: 'verified_user',
  REJECTED: 'gpp_bad',
};

export function titreStatut(statut: StatutKyc): string {
  return TITRES[statut];
}

export function tonStatut(statut: StatutKyc): TonKyc {
  return TONS[statut];
}

export function iconeStatut(statut: StatutKyc): string {
  return ICONES[statut];
}

/**
 * Ce que le statut signifie pour le prestataire, avec ses dates. Le motif d'un refus est affiché à part, tel que
 * l'administrateur l'a écrit.
 */
export function descriptionStatut(dossier: DossierKyc): string {
  switch (dossier.statut) {
    case 'NOT_SUBMITTED':
      return 'Envoyez une photo ou un scan de votre carte nationale d’identité pour faire vérifier votre identité.';
    case 'PENDING':
      return `Votre pièce, envoyée${le(dossier.soumisLe)}, est en cours d’examen. Vous recevrez une notification dès la décision.`;
    case 'APPROVED':
      return `Votre identité a été vérifiée${le(dossier.decideLe)} : le badge « Identité vérifiée » figure sur votre profil.`;
    case 'REJECTED':
      return `Votre pièce a été refusée${le(dossier.decideLe)}. Envoyez-en une nouvelle en tenant compte du motif.`;
  }
}

function le(date: string | null): string {
  const instant = date === null ? null : instantServeur(date);
  return instant === null ? '' : ` le ${dateEnLettres(instant)}`;
}

/** Résumé du statut sur la tuile du profil (mêmes mots que le mobile). */
export function resumeTuile(etat: EtatChargement<DossierKyc>): string {
  switch (etat.statut) {
    case 'chargement':
      return 'Chargement du statut…';
    case 'erreur':
      return 'Statut indisponible pour l’instant';
    case 'pret':
      return RESUMES[etat.donnees.statut];
  }
}

const RESUMES: Readonly<Record<StatutKyc, string>> = {
  NOT_SUBMITTED: 'À faire : envoyez votre pièce d’identité',
  PENDING: 'En cours d’examen',
  APPROVED: 'Identité vérifiée',
  REJECTED: 'Pièce refusée : envoyez-en une autre',
};

/** Action proposée par la tuile : envoyer quand c'est possible, consulter sinon. */
export function lienTuile(etat: EtatChargement<DossierKyc>): string {
  if (etat.statut !== 'pret') {
    return 'Voir ma vérification';
  }
  switch (etat.donnees.statut) {
    case 'NOT_SUBMITTED':
      return 'Faire vérifier mon identité';
    case 'REJECTED':
      return 'Envoyer une nouvelle pièce';
    default:
      return 'Voir ma vérification';
  }
}

const TAILLE_MAX = `${TAILLE_MAX_PIECE_OCTETS / (1024 * 1024)} Mo`;

export function echecPiece(echec: EchecPiece): string {
  switch (echec.raison) {
    case 'VIDE':
      return 'Ce fichier est vide. Choisissez-en un autre.';
    case 'INTROUVABLE':
      return 'Le fichier n’a pas pu être lu. Réessayez, ou choisissez-en un autre.';
    case 'FORMAT_NON_ACCEPTE':
      return 'Ce format n’est pas accepté (HEIC, WebP, Word…) : choisissez une photo JPEG ou PNG, ou un PDF.';
    case 'IMAGE_ILLISIBLE':
      return 'Cette image n’a pas pu être lue : le fichier est peut-être abîmé. Choisissez-en une autre.';
    case 'DEFINITION_TROP_GRANDE':
      return `Cette photo est en trop haute définition (${echec.megapixels} Mpx). Réduisez-la, ou choisissez-en une autre.`;
    case 'PDF_TROP_VOLUMINEUX':
      return `Ce PDF dépasse ${TAILLE_MAX}. Choisissez un fichier plus léger, ou envoyez une photo de votre pièce.`;
    case 'PHOTO_TROP_VOLUMINEUSE':
      return `Même compressée, cette photo dépasse ${TAILLE_MAX}. Choisissez-en une autre.`;
  }
}

/** Échec d'un envoi : le motif du serveur est repris quand il est rédigé pour le prestataire (400, 413). */
export function echecEnvoi(echec: EchecKyc): string {
  switch (echec.nature) {
    case 'HORS_LIGNE':
      return 'Pas de connexion : la pièce n’est pas partie. Vérifiez votre connexion, puis réessayez.';
    case 'PIECE_REFUSEE':
      return echec.motif ?? 'Le serveur n’accepte pas cette pièce. Choisissez-en une autre.';
    case 'TROP_VOLUMINEUSE':
      return echec.motif ?? `Cette pièce dépasse la taille acceptée (${TAILLE_MAX}). Choisissez-en une autre.`;
    case 'SESSION_EXPIREE':
      return 'Votre session a expiré : reconnectez-vous pour envoyer votre pièce.';
    case 'ACCES_REFUSE':
      return 'La vérification d’identité est réservée aux comptes prestataires actifs.';
    default:
      return 'L’envoi n’a pas abouti. Réessayez dans un instant.';
  }
}

export interface PresentationEchecDossier {
  readonly titre: string;
  readonly message: string;
  readonly peutReessayer: boolean;
}

/** Échec de la lecture du dossier ; une nature qui ne concerne que l'envoi est un échec inconnu. */
export function echecDossier(nature: NatureEchecKyc): PresentationEchecDossier {
  switch (nature) {
    case 'HORS_LIGNE':
      return { titre: 'Pas de connexion', message: 'Vérifiez votre connexion, puis réessayez.', peutReessayer: true };
    case 'SESSION_EXPIREE':
      return {
        titre: 'Session expirée',
        message: 'Reconnectez-vous pour consulter votre vérification d’identité.',
        peutReessayer: false,
      };
    case 'ACCES_REFUSE':
      return {
        titre: 'Réservé aux prestataires',
        message: 'La vérification d’identité concerne les comptes prestataires actifs.',
        peutReessayer: false,
      };
    default:
      return {
        titre: 'Chargement impossible',
        message: 'Votre dossier n’a pas pu être chargé. Réessayez dans un instant.',
        peutReessayer: peutReessayer('INCONNUE'),
      };
  }
}

export function annonceEnvoiReussi(): string {
  return 'Pièce envoyée : elle sera examinée par l’équipe Kartier.';
}

/** Envoi refusé par le serveur dans l'état du dossier (409) : son explication, ou à défaut le dossier relu. */
export function annonceRefusEnvoi(motif: string | null): string {
  return motif ?? 'Votre dossier a changé entre-temps : il est affiché à jour.';
}

/** « Envoi en cours… », puis « Envoi en cours : 45 % » dès que la part envoyée est connue. */
export function progressionEnvoi(part: number | null): string {
  return part === null ? 'Envoi en cours…' : `Envoi en cours : ${Math.round(part * 100)} %`;
}

const FORMAT_MO = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

/** Taille d'un fichier : en Ko (au moins 1) sous 1 Mio, en Mo au-delà. */
export function tailleFichier(octets: number): string {
  if (octets < 1024 * 1024) {
    return `${Math.max(1, Math.round(octets / 1024))} Ko`;
  }
  return `${FORMAT_MO.format(octets / (1024 * 1024))} Mo`;
}
