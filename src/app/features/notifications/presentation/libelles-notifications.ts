import { NatureEchecNotifications } from '../domain/models/echec-notifications.model';

/**
 * Textes des notifications, repris du client mobile (PR mobile #46) pour que le web dise la même chose. Les textes
 * propres au web (pastille d'un lien de menu, annonce d'une arrivée, boîte de l'administration) suivent le même ton.
 */

/** « 1 non lue », « 3 non lues ». */
export function libelleNonLues(nombre: number): string {
  return nombre === 1 ? '1 non lue' : `${nombre} non lues`;
}

/** Chiffre affiché dans la pastille du menu : plafonné à « 99+ » (le nombre exact est dit aux lecteurs d'écran). */
export function textePastille(nombre: number): string {
  return nombre > 99 ? '99+' : String(nombre);
}

/**
 * Nom accessible du lien « Notifications » du menu (l'infobulle de la cloche du client mobile) : « Notifications » tant
 * que le nombre est inconnu ou nul, « Notifications, 3 non lues » sinon. Il commence par le libellé visible (WCAG 2.5.3).
 */
export function nomLienNotifications(nombre: number | null): string {
  return nombre === null || nombre === 0 ? 'Notifications' : `Notifications, ${libelleNonLues(nombre)}`;
}

/**
 * Annonce polie d'une arrivée de notifications (le nombre de non lues a augmenté depuis la dernière lecture).
 * Rien au premier nombre connu (le lien le dit déjà) ni quand il baisse (lecture, « Tout marquer comme lu », déjà
 * annoncé par la page) : une pastille qui parlerait à chaque relecture serait du bruit.
 */
export function annonceArrivee(avant: number | null, apres: number): string | null {
  if (avant === null || apres <= avant) {
    return null;
  }
  const arrivees = apres - avant;
  const debut = arrivees === 1 ? 'Nouvelle notification' : `${arrivees} nouvelles notifications`;
  return `${debut} : ${libelleNonLues(apres)}.`;
}

/** Titre et explication de l'échec du premier chargement de la boîte. */
export function echecLecture(nature: NatureEchecNotifications): { readonly titre: string; readonly message: string } {
  switch (nature) {
    case 'HORS_LIGNE':
      return { titre: 'Pas de connexion internet', message: 'Vérifiez votre connexion, puis réessayez.' };
    case 'INTROUVABLE':
      return { titre: 'Notifications indisponibles', message: 'Ce service ne répond pas pour le moment.' };
    default:
      return {
        titre: 'Notifications indisponibles',
        message: 'Vos notifications n’ont pas pu être chargées. Réessayez dans un instant.',
      };
  }
}

/** Issue d'une action demandée par l'utilisateur sur une boîte affichée. */
export type ResultatAction =
  | { readonly action: 'actualisation' | 'marquage'; readonly issue: 'reussie' }
  | { readonly action: 'actualisation' | 'marquage'; readonly issue: 'echouee'; readonly nature: NatureEchecNotifications };

/** Message bref qui annonce l'issue d'une action ; `null` quand il n'y a rien à dire (liste actualisée sous les yeux). */
export function messageResultat(resultat: ResultatAction): string | null {
  const horsLigne = resultat.issue === 'echouee' && resultat.nature === 'HORS_LIGNE';
  if (resultat.action === 'marquage') {
    if (resultat.issue === 'reussie') {
      return 'Toutes les notifications sont marquées comme lues.';
    }
    return horsLigne
      ? 'Pas de connexion internet : vos notifications n’ont pas été marquées comme lues.'
      : 'Vos notifications n’ont pas pu être marquées comme lues. Réessayez dans un instant.';
  }
  if (resultat.issue === 'reussie') {
    return null;
  }
  return horsLigne
    ? 'Pas de connexion internet : la liste n’a pas pu être actualisée.'
    : 'La liste n’a pas pu être actualisée. Réessayez dans un instant.';
}

/** Valeur de la donnée de route `espace` de la page des notifications de l'administration. */
export const ESPACE_ADMINISTRATION = 'administration';

/** Explication d'une boîte vide : ce dont l'utilisateur sera prévenu dans son espace. */
export function texteBoiteVide(espace: unknown): string {
  return espace === ESPACE_ADMINISTRATION
    ? 'Vous serez prévenu ici des litiges à concilier ou à trancher.'
    : 'Vous serez prévenu ici de l’avancement de vos demandes, de vos devis et de vos paiements.';
}
