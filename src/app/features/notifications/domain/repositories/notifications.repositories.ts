import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { NotificationRecue } from '../models/notification-recue.model';

/**
 * Ports des notifications in-app : les pages et la pastille du menu dépendent de ces interfaces, jamais de l'API ni du
 * navigateur. Les implémentations (`data/`) sont liées aux jetons par la route de chaque espace (`provideNotifications`) ;
 * les tests leur substituent des doubles en mémoire (`testing/`). L'acteur est toujours l'utilisateur du jeton.
 *
 * Toute erreur est émise en `EchecNotifications`.
 */

/** Boîte de réception de l'utilisateur connecté (`NotificationController` du backend). */
export interface NotificationsRepository {
  /** Toute la boîte, la plus récente d'abord (tri du serveur). Le backend ne la pagine pas. */
  boite(): Observable<readonly NotificationRecue[]>;
  /** Nombre de non lues, sans charger la liste. */
  nombreNonLues(): Observable<number>;
  /**
   * Marque comme lues TOUTES les notifications non lues du serveur, y compris celles arrivées depuis la dernière lecture
   * de la boîte. Il n'existe pas de marquage d'une seule notification (kartier-backend #76).
   */
  marquerToutesLues(): Observable<void>;
}

/**
 * Occasions de relire le nombre de non lues : une notification a peut-être été reçue depuis la dernière lecture.
 *
 * C'est la frontière des notifications Push : aujourd'hui un sondage borné (`SondageNotifications`) ; demain, quand le
 * projet Firebase existera, une implémentation qui émettra aussi à la réception d'un message Firebase Cloud Messaging,
 * sans que la pastille ni les pages changent.
 */
export interface SignauxNotifications {
  /** Émet à chaque occasion ; ne se termine pas d'elle-même (le consommateur se désabonne). */
  signaux(): Observable<void>;
}

export const NOTIFICATIONS_REPOSITORY = new InjectionToken<NotificationsRepository>('NotificationsRepository');
export const SIGNAUX_NOTIFICATIONS = new InjectionToken<SignauxNotifications>('SignauxNotifications');
