import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgFor } from '@angular/common';
import { GroupeNotifications, NotificationDatee } from '../regroupement-notifications';
import { CarteNotificationComponent } from './carte-notification.component';

/**
 * Boîte non vide, par rubrique (« Aujourd’hui », « Hier », « Cette semaine », un mois) : un titre de niveau 2 par
 * rubrique, puis ses notifications en liste (les lecteurs d'écran annoncent leur nombre et permettent de sauter de
 * rubrique en rubrique).
 */
@Component({
  selector: 'app-liste-notifications',
  standalone: true,
  imports: [NgFor, CarteNotificationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *ngFor="let groupe of groupes; trackBy: parLibelle" class="ln__rubrique">
      <h2 class="ln__titre">{{ groupe.libelle }}</h2>
      <ul class="ln__liste">
        <li *ngFor="let element of groupe.elements; trackBy: parIdentifiant">
          <app-carte-notification [element]="element"></app-carte-notification>
        </li>
      </ul>
    </section>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 20px; }
    .ln__titre {
      margin: 0 0 10px;
      font-family: var(--fd, inherit);
      font-size: 14px;
      font-weight: 700;
      letter-spacing: 0.02em;
      color: var(--k-text-2);
    }
    .ln__liste {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
  `],
})
export class ListeNotificationsComponent {
  @Input({ required: true }) groupes: readonly GroupeNotifications[] = [];

  parLibelle(_: number, groupe: GroupeNotifications): string {
    return groupe.libelle;
  }

  parIdentifiant(_: number, element: NotificationDatee): string {
    return element.notification.id;
  }
}
