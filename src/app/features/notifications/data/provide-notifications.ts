import { Provider } from '@angular/core';
import { NOTIFICATIONS_REPOSITORY, SIGNAUX_NOTIFICATIONS } from '../domain/repositories/notifications.repositories';
import { HttpNotificationsRepository } from './repositories/http-notifications.repository';
import { SondageNotifications } from './services/sondage-notifications';

/**
 * Liaison des ports des notifications à leurs implémentations (fournie par la route de chaque espace : client,
 * prestataire, administration). Le jour du Push, seul `SIGNAUX_NOTIFICATIONS` changera d'implémentation.
 */
export function provideNotifications(): Provider[] {
  return [
    { provide: NOTIFICATIONS_REPOSITORY, useExisting: HttpNotificationsRepository },
    { provide: SIGNAUX_NOTIFICATIONS, useExisting: SondageNotifications },
  ];
}
