import { Observable, Subject } from 'rxjs';
import { AppelsDifferes } from '../../../shared/testing/appels-differes';
import { NotificationRecue } from '../domain/models/notification-recue.model';
import { NotificationsRepository, SignauxNotifications } from '../domain/repositories/notifications.repositories';

/** Doubles en mémoire des ports des notifications : chaque appel attend la réponse que donne le test. */

export class NotificationsRepositoryFactice implements NotificationsRepository {
  readonly boiteAppels = new AppelsDifferes<[], readonly NotificationRecue[]>();
  readonly nombreNonLuesAppels = new AppelsDifferes<[], number>();
  readonly marquerToutesLuesAppels = new AppelsDifferes<[], void>();

  boite(): Observable<readonly NotificationRecue[]> {
    return this.boiteAppels.appeler();
  }

  nombreNonLues(): Observable<number> {
    return this.nombreNonLuesAppels.appeler();
  }

  marquerToutesLues(): Observable<void> {
    return this.marquerToutesLuesAppels.appeler();
  }
}

/** Signaux déclenchés à la main par le test (à la place du sondage ou du Push). */
export class SignauxNotificationsFactices implements SignauxNotifications {
  private readonly sujet = new Subject<void>();

  signaux(): Observable<void> {
    return this.sujet.asObservable();
  }

  emettre(): void {
    this.sujet.next();
  }

  /** Vrai tant qu'un consommateur écoute encore. */
  get ecoutes(): boolean {
    return this.sujet.observed;
  }
}
