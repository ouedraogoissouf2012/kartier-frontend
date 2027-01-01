import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { NgIf } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { libelleNonLues } from '../libelles-notifications';

/**
 * En tête de liste : nombre de non lues et « Tout marquer comme lu » (`BarreNonLues` du client mobile).
 *
 * Pendant une opération (marquage, actualisation), l'action est indisponible : `aria-disabled` plutôt que `disabled`,
 * pour qu'un bouton focalisé ne perde pas le focus, et un clic n'envoie rien. (Le bouton Material expose `aria-disabled`
 * comme ENTRÉE : un `[attr.aria-disabled]` serait écrasé par sa propre liaison d'hôte.) Pendant le marquage, elle montre sa
 * progression.
 */
@Component({
  selector: 'app-barre-non-lues',
  standalone: true,
  imports: [NgIf, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bnl">
      <p class="bnl__nombre">{{ libelle }}</p>
      <button
        mat-flat-button
        type="button"
        class="bnl__action"
        [aria-disabled]="indisponible"
        (click)="demander()"
      >
        <mat-spinner *ngIf="marquageEnCours" matButtonIcon diameter="18" aria-hidden="true"></mat-spinner>
        <mat-icon *ngIf="!marquageEnCours" aria-hidden="true">done_all</mat-icon>
        Tout marquer comme lu
      </button>
    </div>
  `,
  styles: [`
    .bnl {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px 16px;
    }
    .bnl__nombre {
      margin: 0;
      font-family: var(--fd, inherit);
      font-size: 15px;
      font-weight: 700;
      color: var(--k-text-strong);
    }
    .bnl__action {
      --mdc-filled-button-container-color: var(--k-inverse);
      --mdc-filled-button-label-text-color: var(--k-on-inverse);
      --mat-filled-button-icon-color: var(--k-on-inverse);
      font-family: var(--fb, inherit);
      font-weight: 700;
      border-radius: 11px;
    }
    .bnl__action mat-spinner { --mdc-circular-progress-active-indicator-color: var(--k-on-inverse); }
    .bnl__action[aria-disabled='true'] { opacity: 0.7; cursor: not-allowed; }
    /* Le calque d'état du bouton plein (12 %) se voit à peine sur le fond inverse : anneau net, détaché par un écart. */
    .bnl__action:focus-visible { outline: 2px solid var(--k-text-strong); outline-offset: 2px; }
  `],
})
export class BarreNonLuesComponent {
  @Input({ required: true }) nonLues = 0;
  /** Une opération est en cours sur la boîte : l'action ne doit rien envoyer. */
  @Input() indisponible = false;
  @Input() marquageEnCours = false;
  @Output() readonly toutMarquerLu = new EventEmitter<void>();

  get libelle(): string {
    return libelleNonLues(this.nonLues);
  }

  demander(): void {
    if (!this.indisponible) {
      this.toutMarquerLu.emit();
    }
  }
}
