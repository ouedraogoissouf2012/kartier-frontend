/**
 * Une notification de la boîte de réception in-app, avec son état lu / non lu (`NotificationRecue` du backend).
 *
 * Le nom évite `Notification` du navigateur (API des notifications système), qui désigne tout autre chose.
 * Le backend n'expose ni le type d'une notification (paiement, devis, litige… : kartier-backend #87) ni l'écran vers
 * lequel elle mène : une notification n'est qu'un titre, un message et un instant.
 */
export interface NotificationRecue {
  readonly id: string;
  readonly titre: string;
  readonly message: string;
  readonly lue: boolean;
  /** Instant de réception, lu par l'utilitaire partagé des dates du serveur (`instantServeur`). */
  readonly recueLe: Date;
}

/** La même notification, lue (elle-même si elle l'est déjà). */
export function marqueeLue(notification: NotificationRecue): NotificationRecue {
  return notification.lue ? notification : { ...notification, lue: true };
}

/** Nombre de non lues d'une liste : le compteur d'une page dit toujours ce que l'on y voit. */
export function nombreNonLues(notifications: readonly NotificationRecue[]): number {
  return notifications.filter((notification) => !notification.lue).length;
}
