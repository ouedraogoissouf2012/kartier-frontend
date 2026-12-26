import { HttpErrorResponse } from '@angular/common/http';

const SERVEUR_INJOIGNABLE = 'Serveur injoignable. Vérifiez votre connexion puis réessayez.';

/**
 * Message à montrer à l'utilisateur pour une erreur d'appel à l'API.
 *
 * - Refus métier (4xx) : le message du corps `ErrorResponse` du backend ({ status, message, timestamp }), rédigé pour
 *   l'utilisateur (ex. transition de statut refusée, 409).
 * - Erreur serveur (5xx) : jamais le message reçu, qui peut exposer des détails internes ; le message par défaut.
 * - Statut 0 : la requête n'a pas abouti (réseau, CORS, serveur arrêté).
 */
export function messageErreurHttp(erreur: unknown, defaut: string): string {
  if (!(erreur instanceof HttpErrorResponse)) {
    return defaut;
  }
  if (erreur.status === 0) {
    return SERVEUR_INJOIGNABLE;
  }
  if (erreur.status >= 400 && erreur.status < 500) {
    const message = messageDuCorps(erreur.error);
    if (message !== null) {
      return message;
    }
  }
  return defaut;
}

function messageDuCorps(corps: unknown): string | null {
  if (typeof corps !== 'object' || corps === null || !('message' in corps)) {
    return null;
  }
  const message = (corps as { message: unknown }).message;
  return typeof message === 'string' && message.trim() !== '' ? message : null;
}
