import { NotificationRecue } from '../domain/models/notification-recue.model';

/** Notification de test ; par défaut non lue, reçue le vendredi 25 décembre 2026 à 9 h 30. */
export function uneNotification(surcharges: Partial<NotificationRecue> = {}): NotificationRecue {
  return {
    id: 'n1',
    titre: 'Nouveau devis',
    message: 'Koffi vous propose un devis de 15 000 FCFA pour « Fuite sous l’évier ».',
    lue: false,
    recueLe: new Date(2026, 11, 25, 9, 30),
    ...surcharges,
  };
}
