/**
 * Échec d'un échange avec le serveur au sujet des notifications, tel que les ports le décrivent : les pages raisonnent
 * sur la nature de l'échec, jamais sur un statut HTTP ni sur le texte d'une exception (comme `CauseEchecChargement` du
 * client mobile).
 * - `HORS_LIGNE` : aucune réponse du serveur (réseau coupé, serveur arrêté) ;
 * - `INTROUVABLE` : le service des notifications n'existe pas sur ce serveur (404) : réessayer ne changerait rien ;
 * - `INCONNUE` : tout le reste (5xx, session refusée, réponse illisible) ; une nouvelle tentative peut réussir.
 */
export type NatureEchecNotifications = 'HORS_LIGNE' | 'INTROUVABLE' | 'INCONNUE';

export class EchecNotifications extends Error {
  constructor(readonly nature: NatureEchecNotifications) {
    super(`Notifications : échec ${nature}`);
    this.name = 'EchecNotifications';
  }
}

/** Toute erreur reçue d'un port des notifications, ramenée à un {@link EchecNotifications} (inattendue : `INCONNUE`). */
export function enEchecNotifications(erreur: unknown): EchecNotifications {
  return erreur instanceof EchecNotifications ? erreur : new EchecNotifications('INCONNUE');
}

/** Une nouvelle tentative a-t-elle une chance d'aboutir ? Pas quand le service est introuvable. */
export function peutReessayer(nature: NatureEchecNotifications): boolean {
  return nature !== 'INTROUVABLE';
}
