import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { EMPTY, Observable, distinctUntilChanged, fromEvent, map, startWith, switchMap, timer } from 'rxjs';
import { SignauxNotifications } from '../../domain/repositories/notifications.repositories';

/**
 * Période du sondage : une lecture de `GET /notifications/count` par minute et par onglet affiché, au plus.
 *
 * Les notifications Kartier suivent des demandes, des devis, des paiements et des litiges : aucune n'exige la seconde,
 * et le temps réel viendra des notifications Push (frontière `SignauxNotifications`). Côté serveur, ce comptage est une
 * requête sur un index partiel (`idx_notifications_non_lue`, migration V11).
 */
export const PERIODE_SONDAGE_NOTIFICATIONS_MS = 60_000;

/**
 * Signaux par sondage borné, en attendant le Push :
 * - un signal par période tant que l'onglet est affiché ;
 * - aucun quand l'onglet est en arrière-plan (ni requête, ni batterie dépensée pour une pastille que personne ne voit) ;
 * - un signal immédiat au retour sur l'onglet (rattrapage), puis la période reprend de là.
 * Le chargement initial n'en fait pas partie : le consommateur lit lui-même le compteur au démarrage.
 */
@Injectable({ providedIn: 'root' })
export class SondageNotifications implements SignauxNotifications {
  private readonly document = inject(DOCUMENT);

  signaux(): Observable<void> {
    const doc = this.document;
    const visible = (): boolean => doc.visibilityState === 'visible';
    return fromEvent(doc, 'visibilitychange').pipe(
      map(visible),
      startWith(visible()),
      distinctUntilChanged(),
      // Rang 0 : état au démarrage (pas de rattrapage) ; ensuite, chaque retour sur l'onglet relit tout de suite.
      switchMap((affiche, rang) => (affiche ? timer(rang === 0 ? PERIODE_SONDAGE_NOTIFICATIONS_MS : 0, PERIODE_SONDAGE_NOTIFICATIONS_MS) : EMPTY)),
      map((): void => undefined),
    );
  }
}
