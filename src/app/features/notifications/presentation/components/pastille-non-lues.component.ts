import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgIf } from '@angular/common';
import { textePastille, texteMasqueLien } from '../libelles-notifications';

/**
 * Pastille du nombre de non lues, posée dans le lien « Notifications » du menu des coques. Le chiffre affiché (plafonné
 * à 99+) est caché aux lecteurs d'écran ; un texte masqué complète le nom du lien avec le nombre exact :
 * « Notifications, 3 non lues » (comme l'infobulle de la cloche du client mobile). Rien quand le nombre est inconnu ou nul.
 */
@Component({
  selector: 'app-pastille-non-lues',
  standalone: true,
  imports: [NgIf],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *ngIf="nombre !== null && nombre > 0">
      <span class="pnl__chiffre" aria-hidden="true">{{ chiffre }}</span>
      <span class="pnl__masque">{{ masque }}</span>
    </ng-container>
  `,
  styles: [`
    /*
     * La coque place la pastille (marge, alignement) par une classe posée sur l'élément hôte. Hôte positionné : le texte
     * masqué (absolu) y reste contenu ; sinon son bloc conteneur serait la fenêtre, il échapperait au défilement horizontal
     * du menu (téléphone) et ferait déborder la page (mesuré : +315 px à 390 px).
     */
    :host { display: inline-flex; align-items: center; position: relative; }
    .pnl__chiffre {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 20px;
      height: 20px;
      padding: 0 6px;
      box-sizing: border-box;
      border-radius: 10px;
      background: var(--k-pastille);
      color: var(--k-on-pastille);
      font-family: var(--fb, inherit);
      font-size: 11px;
      font-weight: 700;
      line-height: 1;
      font-variant-numeric: tabular-nums;
      flex-shrink: 0;
    }
    .pnl__masque {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
    }
  `],
})
export class PastilleNonLuesComponent {
  /** Nombre de non lues ; `null` tant qu'il est inconnu. */
  @Input() nombre: number | null = null;

  get chiffre(): string {
    return textePastille(this.nombre ?? 0);
  }

  get masque(): string {
    return texteMasqueLien(this.nombre ?? 0);
  }
}
