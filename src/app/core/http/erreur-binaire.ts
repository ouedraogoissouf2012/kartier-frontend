import { HttpErrorResponse } from '@angular/common/http';
import { MonoTypeOperatorFunction, catchError, from, switchMap, throwError } from 'rxjs';

/**
 * Un appel binaire (`responseType: 'blob'`) reçoit AUSSI son corps d'erreur en `Blob` : le message JSON du serveur
 * (`ErrorResponse`) serait perdu pour `messageErreurHttp`. Cet opérateur relit ce corps et relance la même erreur
 * (statut, adresse, en-têtes) avec le JSON décodé ; un corps qui n'est pas du JSON devient `null`. Les autres erreurs
 * passent telles quelles.
 */
export function relireErreurBinaire<T>(): MonoTypeOperatorFunction<T> {
  return catchError((erreur: unknown) => {
    if (!(erreur instanceof HttpErrorResponse) || !(erreur.error instanceof Blob)) {
      return throwError(() => erreur);
    }
    return from(erreur.error.text()).pipe(
      switchMap((texte) =>
        throwError(
          () =>
            new HttpErrorResponse({
              error: jsonOuNull(texte),
              headers: erreur.headers,
              status: erreur.status,
              statusText: erreur.statusText,
              url: erreur.url ?? undefined,
            }),
        ),
      ),
    );
  });
}

function jsonOuNull(texte: string): unknown {
  try {
    return JSON.parse(texte);
  } catch {
    return null;
  }
}
