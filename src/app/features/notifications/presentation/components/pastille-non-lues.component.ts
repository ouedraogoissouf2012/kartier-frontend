import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgIf } from '@angular/common';
import { textePastille } from '../libelles-notifications';

/**
 * Pastille du nombre de non lues, posée dans le lien « Notifications » du menu des coques : purement visuelle (chiffre
 * plafonné à 99+, caché aux lecteurs d'écran). Le nombre exact leur est dit par le NOM du lien, que la coque pose
 * (`nomLienNotifications` : « Notifications, 3 non lues », l'infobulle de la cloche du client mobile). Un texte masqué
 * dans le lien ne le permettait pas exactement : ses enfants sont des éléments flexibles, Chrome insère une espace entre
 * eux (« Notifications , 3 non lues », mesuré dans l'arbre d'accessibilité). Rien quand le nombre est inconnu ou nul.
 */
@Component({
  selector: 'app-pastille-non-lues',
  standalone: true,
  imports: [NgIf],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span *ngIf="nombre !== null && nombre > 0" class="pnl__chiffre" aria-hidden="true">{{ chiffre }}</span>`,
  styles: [`
    /*
     * La coque place la pastille (marge, alignement) par une classe posée sur l'élément hôte. Sans chiffre, l'hôte (qui ne
     * contient alors que l'ancre commentaire du *ngIf) ne prend aucune place : sinon il recevrait l'espacement du lien
     * flexible (mesuré : lien « Notifications » 8 px plus large à 390 px, sans pastille).
     */
    :host { display: inline-flex; align-items: center; }
    :host:empty { display: none; }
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
  `],
})
export class PastilleNonLuesComponent {
  /** Nombre de non lues ; `null` tant qu'il est inconnu. */
  @Input() nombre: number | null = null;

  get chiffre(): string {
    return textePastille(this.nombre ?? 0);
  }
}
