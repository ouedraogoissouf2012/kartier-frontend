/**
 * Échec d'un échange avec le serveur au sujet de la vérification d'identité, tel que le port le décrit : les pages
 * raisonnent sur la nature de l'échec, jamais sur un statut HTTP ni sur le texte d'une exception.
 * - `HORS_LIGNE` : aucune réponse du serveur (réseau coupé, serveur arrêté) ; rien n'est parti ;
 * - `SESSION_EXPIREE` : jeton expiré ou absent (401) : seule une reconnexion y remédie ;
 * - `ACCES_REFUSE` : compte qui n'est pas un prestataire, ou désactivé (403) ;
 * - `CONFLIT` : le dossier ne permet pas l'envoi dans son état actuel (409 : examen en cours, identité déjà vérifiée,
 *   envoi concurrent) : il faut relire le dossier ;
 * - `PIECE_REFUSEE` : le serveur refuse la pièce (400 : vide, format non accepté) ;
 * - `TROP_VOLUMINEUSE` : au-delà de la taille acceptée (413) ;
 * - `INCONNUE` : tout le reste (5xx, 415, réponse illisible ou incohérente) ; une nouvelle tentative peut réussir.
 */
export type NatureEchecKyc =
  | 'HORS_LIGNE'
  | 'SESSION_EXPIREE'
  | 'ACCES_REFUSE'
  | 'CONFLIT'
  | 'PIECE_REFUSEE'
  | 'TROP_VOLUMINEUSE'
  | 'INCONNUE';

export class EchecKyc extends Error {
  /**
   * @param motif explication que le serveur destine au prestataire (message d'un refus 400, 409 ou 413), s'il en a
   *              donné une lisible ; jamais le message d'une erreur 5xx ni celui, technique, d'un 415.
   */
  constructor(
    readonly nature: NatureEchecKyc,
    readonly motif: string | null = null,
  ) {
    super(`Vérification d’identité : échec ${nature}`);
    this.name = 'EchecKyc';
  }
}

/** Toute erreur reçue d'un port KYC, ramenée à un {@link EchecKyc} (une erreur inattendue est `INCONNUE`). */
export function enEchecKyc(erreur: unknown): EchecKyc {
  return erreur instanceof EchecKyc ? erreur : new EchecKyc('INCONNUE');
}

/** Une nouvelle tentative, sans rien changer, peut réussir. */
export function peutReessayer(nature: NatureEchecKyc): boolean {
  return nature === 'HORS_LIGNE' || nature === 'INCONNUE';
}
