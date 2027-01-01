import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgIf } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { NotificationRecue } from '../../domain/models/notification-recue.model';
import { NotificationDatee } from '../regroupement-notifications';

/**
 * Une notification de la liste : pastille d'icône, titre, message complet, horodatage (`TuileNotification` du mobile).
 *
 * Non lue, elle se distingue sans dépendre de la couleur seule : fond teinté, titre en gras, point et icône active, et
 * « Non lue » dit en tête aux lecteurs d'écran.
 *
 * Elle n'est PAS interactive : le backend ne permet pas de marquer une seule notification (kartier-backend #76) et ne dit
 * pas vers quel écran elle mène (pas de type, #87). Une carte qui réagirait au clic sans rien faire tromperait
 * l'utilisateur ; la page d'origine appelait un `PUT /notifications/{id}/lire` qui n'existe pas.
 */
@Component({
  selector: 'app-carte-notification',
  standalone: true,
  imports: [NgIf, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="cn" [class.cn--non-lue]="nonLue">
      <span class="cn__icone" aria-hidden="true">
        <mat-icon>{{ nonLue ? 'notifications_active' : 'notifications_none' }}</mat-icon>
      </span>
      <div class="cn__corps">
        <div class="cn__entete">
          <p class="cn__titre"><span *ngIf="nonLue" class="cn__masque">Non lue : </span>{{ notification.titre }}</p>
          <span *ngIf="nonLue" class="cn__point" aria-hidden="true"></span>
        </div>
        <p class="cn__message">{{ notification.message }}</p>
        <time class="cn__date" [attr.datetime]="element.datetime">{{ element.horodatage }}</time>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    /* Positionnée : « Non lue » masqué (absolu) reste dans la carte, donc dans la zone qui défile. */
    .cn {
      position: relative;
      display: flex;
      align-items: flex-start;
      gap: 14px;
      padding: 16px;
      border-radius: 16px;
      background: var(--k-card);
      border: 1px solid var(--k-card-border);
      backdrop-filter: var(--k-glass-blur);
    }
    .cn--non-lue {
      background: var(--k-card-highlight);
      border-color: rgba(var(--k-primary-rgb), 0.20);
      border-left: 3px solid var(--k-primary-500);
    }

    .cn__icone {
      width: 40px; height: 40px;
      border-radius: 12px;
      background: var(--k-fill);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .cn__icone mat-icon {
      font-size: 22px; width: 22px; height: 22px;
      color: var(--k-text-2);
    }
    .cn--non-lue .cn__icone { background: rgba(var(--k-primary-rgb), 0.12); }
    .cn--non-lue .cn__icone mat-icon { color: var(--k-on-primary-tint-2); }

    .cn__corps { flex: 1; min-width: 0; }
    .cn__entete { display: flex; align-items: flex-start; gap: 8px; }
    .cn__titre {
      flex: 1;
      min-width: 0;
      margin: 0 0 4px;
      font-family: var(--fd, inherit);
      font-size: 15px;
      font-weight: 600;
      line-height: 1.35;
      color: var(--k-text-strong);
      overflow-wrap: anywhere;
    }
    .cn--non-lue .cn__titre { font-weight: 700; }
    .cn__point {
      width: 10px; height: 10px;
      margin-top: 5px;
      border-radius: 50%;
      background: var(--k-on-primary-tint-2);
      flex-shrink: 0;
    }
    .cn__message {
      margin: 0 0 8px;
      font-family: var(--fb, inherit);
      font-size: 14px;
      line-height: 1.5;
      color: var(--k-text-2);
      overflow-wrap: anywhere;
      white-space: pre-line;
    }
    .cn__date {
      display: block;
      font-family: var(--fb, inherit);
      font-size: 12px;
      color: var(--k-text-2);
    }
    .cn__masque {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
    }
  `],
})
export class CarteNotificationComponent {
  @Input({ required: true }) element!: NotificationDatee;

  get notification(): NotificationRecue {
    return this.element.notification;
  }

  get nonLue(): boolean {
    return !this.element.notification.lue;
  }
}
