import { RoleRevue } from '../domain/models/revue-demande.model';
import { COMMENTAIRE_LONGUEUR_MAX, ErreurSaisieRevue, NOTE_MAX, NOTE_MIN } from '../domain/models/saisie-revue.model';
import { CauseEchecLecture, ResultatNotation } from './suivi-revue';

/**
 * Textes de l'évaluation, en un seul endroit pour être relus et testés. Ce sont ceux du client mobile
 * (`LibellesRevue`, kartier-mobile #50), sauf l'absence de réponse du serveur : sur le web, elle ne prouve pas une
 * connexion coupée (serveur arrêté, relais), d'où « Serveur injoignable », comme partout ailleurs dans l'application.
 */

/** Ton d'une annonce : il choisit les jetons de couleur et l'icône. */
export type TonAnnonce = 'succes' | 'attention' | 'danger';

export interface AnnonceRevue {
  readonly message: string;
  readonly ton: TonAnnonce;
}

/** L'autre partie de la demande, celle que le lecteur note. */
export function autrePartie(role: RoleRevue): string {
  return role === 'CLIENT' ? 'votre prestataire' : 'votre client';
}

const QUALIFICATIFS: Readonly<Record<number, string>> = { 1: 'Très mauvais', 2: 'Mauvais', 3: 'Correct', 4: 'Bien', 5: 'Excellent' };

export function qualificatif(note: number): string {
  return QUALIFICATIFS[note] ?? '';
}

/** Nom d'une étoile du sélecteur pour les lecteurs d'écran : « 4 étoiles sur 5 : Bien ». */
export function libelleEtoile(note: number): string {
  return `${note} ${note === 1 ? 'étoile' : 'étoiles'} sur ${NOTE_MAX} : ${qualificatif(note)}`;
}

/** « 4/5 », pour la vue. */
export function noteSur5(note: number): string {
  return `${note}/${NOTE_MAX}`;
}

/** « 4 sur 5 », pour la voix (« 4/5 » serait lu « 4 barre oblique 5 » ou « quatre cinquièmes »). */
export function noteLue(note: number): string {
  return `${note} sur ${NOTE_MAX}`;
}

export function erreurSaisie(erreur: ErreurSaisieRevue): string {
  switch (erreur) {
    case 'NOTE_ABSENTE':
    case 'NOTE_HORS_BORNES':
      return `Choisissez une note de ${NOTE_MIN} à ${NOTE_MAX} étoiles.`;
    case 'COMMENTAIRE_TROP_LONG':
      return `Votre commentaire dépasse ${COMMENTAIRE_LONGUEUR_MAX} caractères.`;
  }
}

/** Ce qu'il faut annoncer après une note ; `null` si rien n'a été fait. */
export function annonceNotation(resultat: ResultatNotation | null): AnnonceRevue | null {
  if (resultat === null) {
    return null;
  }
  switch (resultat.issue) {
    case 'enregistree':
      return { message: 'Votre note est envoyée.', ton: 'succes' };
    case 'refusee':
      return {
        message: resultat.motif ?? 'Votre note n’a pas été enregistrée : l’évaluation de cette demande a changé.',
        ton: 'attention',
      };
    case 'echouee':
      return { message: messageEchecNotation(resultat.cause, resultat.motif), ton: 'danger' };
  }
}

function messageEchecNotation(cause: Extract<ResultatNotation, { issue: 'echouee' }>['cause'], motif: string | null): string {
  switch (cause) {
    case 'HORS_LIGNE':
      return 'Serveur injoignable : votre note n’a pas été envoyée. Vérifiez votre connexion, puis réessayez.';
    case 'SAISIE_REFUSEE':
      return motif ?? 'Votre note n’a pas été acceptée. Vérifiez-la, puis réessayez.';
    case 'INACCESSIBLE':
      return 'Cette demande ne vous est plus accessible : votre note n’a pas été envoyée.';
    case 'INCONNUE':
      return 'Votre note n’a pas pu être envoyée. Réessayez dans un instant.';
  }
}

/** Titre et message d'une lecture en échec : ce qui s'est passé, jamais le texte technique. */
export function echecLecture(cause: CauseEchecLecture): { readonly titre: string; readonly message: string } {
  switch (cause) {
    case 'HORS_LIGNE':
      return { titre: 'Serveur injoignable', message: 'Vérifiez votre connexion, puis réessayez.' };
    case 'INTROUVABLE':
      return { titre: 'Évaluation indisponible', message: 'Cette demande est introuvable, ou ne vous concerne pas.' };
    case 'INCONNUE':
      return { titre: 'Évaluation indisponible', message: 'L’évaluation n’a pas pu être chargée. Réessayez dans un instant.' };
  }
}
