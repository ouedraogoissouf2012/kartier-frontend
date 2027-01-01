import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { EchecNotifications } from '../../domain/models/echec-notifications.model';
import { NotificationRecue } from '../../domain/models/notification-recue.model';
import { NotificationsRepository } from '../../domain/repositories/notifications.repositories';
import { versBoite, versNombreNonLues } from './contrat-notifications-api';

/**
 * Boîte de réception in-app (`NotificationController`, kartier-backend) : `GET /notifications`, `GET /notifications/count`
 * et `PUT /notifications/lire-toutes`. Aucun autre point d'accès n'existe : ni marquage d'une seule notification
 * (backend #76), ni pagination. Toute erreur, de transport ou de contrat, est émise en {@link EchecNotifications}.
 */
@Injectable({ providedIn: 'root' })
export class HttpNotificationsRepository implements NotificationsRepository {
  constructor(private readonly api: ApiService) {}

  boite(): Observable<readonly NotificationRecue[]> {
    return this.api.get<unknown>('/notifications').pipe(map(versBoite), catchError(versEchec));
  }

  nombreNonLues(): Observable<number> {
    return this.api.get<unknown>('/notifications/count').pipe(map(versNombreNonLues), catchError(versEchec));
  }

  marquerToutesLues(): Observable<void> {
    // 204 sans corps ; le serveur n'attend aucun corps.
    return this.api.put<unknown>('/notifications/lire-toutes', null).pipe(
      map(() => undefined),
      catchError(versEchec),
    );
  }
}

function versEchec(erreur: unknown): Observable<never> {
  return throwError(() => new EchecNotifications(natureDe(erreur)));
}

/** Une réponse illisible (contrat non respecté) est un échec inconnu, comme une erreur serveur. */
function natureDe(erreur: unknown): EchecNotifications['nature'] {
  if (!(erreur instanceof HttpErrorResponse)) {
    return 'INCONNUE';
  }
  switch (erreur.status) {
    case 0:
      return 'HORS_LIGNE';
    case 404:
      return 'INTROUVABLE';
    default:
      return 'INCONNUE';
  }
}
