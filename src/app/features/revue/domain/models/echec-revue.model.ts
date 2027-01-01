/**
 * Échec d'un échange avec le serveur au sujet d'une revue, tel que le port le décrit : les pages raisonnent sur la
 * nature de l'échec, jamais sur un statut HTTP ni sur le texte d'une exception.
 * - `HORS_LIGNE` : aucune réponse du serveur (réseau coupé, serveur arrêté) ; rien n'est enregistré ;
 * - `INACCESSIBLE` : demande inconnue (404) ou qui ne concerne pas l'utilisateur (403, kartier-backend #85) ;
 * - `CONFLIT` : le serveur refuse la note en l'état de la revue (409 : déjà notée, délai écoulé, demande non terminée) ;
 * - `SAISIE_REFUSEE` : le serveur refuse la saisie (400) ;
 * - `INCONNUE` : tout le reste (5xx, réponse illisible) ; une nouvelle tentative peut réussir.
 */
export type NatureEchecRevue = 'HORS_LIGNE' | 'INACCESSIBLE' | 'CONFLIT' | 'SAISIE_REFUSEE' | 'INCONNUE';

export class EchecRevue extends Error {
  /**
   * @param motif explication que le serveur destine à l'utilisateur (message d'un refus 4xx), s'il en a donné une
   *              lisible ; jamais le message d'une erreur 5xx.
   */
  constructor(
    readonly nature: NatureEchecRevue,
    readonly motif: string | null = null,
  ) {
    super(motif === null ? `Revue : échec ${nature}` : `Revue : échec ${nature} (${motif})`);
    this.name = 'EchecRevue';
  }
}

/** Toute erreur reçue d'un port de revue, ramenée à un {@link EchecRevue} (une erreur inattendue est `INCONNUE`). */
export function enEchecRevue(erreur: unknown): EchecRevue {
  return erreur instanceof EchecRevue ? erreur : new EchecRevue('INCONNUE');
}
