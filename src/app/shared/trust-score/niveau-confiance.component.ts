import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgClass, NgFor, NgIf } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { PresentationNiveau, presentationNiveau } from './niveau-confiance';

/** Les trois barres de la jauge, de la plus courte à la plus haute (repère SVG de 16 × 16). */
const BARRES = [
  { x: 1, y: 10, hauteur: 5 },
  { x: 6.25, y: 6, hauteur: 9 },
  { x: 11.5, y: 2, hauteur: 13 },
] as const;

/**
 * Niveau de confiance lu dans un Trust Score (« Confiance élevée »), en puce colorée posée sur une carte. Le libellé et
 * la jauge (une, deux ou trois barres pleines sur trois, en SVG : lisible même à petite taille) portent l'information ;
 * la couleur ne fait que la renforcer. Sans score : « Pas encore de score » et un sablier, en neutre.
 */
@Component({
  selector: 'app-niveau-confiance',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span *ngIf="presentation as p" class="k-chip nc" [ngClass]="'nc--' + p.ton">
      <svg *ngIf="p.barres > 0" class="nc__barres" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <rect
          *ngFor="let b of barres; let i = index"
          class="nc__barre"
          [class.nc__barre--pleine]="i < p.barres"
          [attr.x]="b.x"
          [attr.y]="b.y"
          width="3.5"
          [attr.height]="b.hauteur"
          rx="1"
        ></rect>
      </svg>
      <mat-icon *ngIf="p.barres === 0" class="nc__icone" aria-hidden="true">hourglass_empty</mat-icon>
      <span class="nc__libelle">{{ p.libelle }}</span>
    </span>
  `,
  styles: [`
    :host { display: inline-flex; }
    .nc { gap: 6px; padding: 4px 12px 4px 9px; font-size: 13px; font-weight: 700; }
    .nc__icone { font-size: 16px; width: 16px; height: 16px; }
    .nc__barres { width: 16px; height: 16px; flex-shrink: 0; }
    .nc__barre { fill: currentColor; opacity: 0.25; }
    .nc__barre--pleine { opacity: 1; }
    .nc--danger    { background: var(--k-danger-bg);  color: var(--k-danger-strong); box-shadow: inset 0 0 0 1px var(--k-danger-border); }
    .nc--attention { background: var(--k-warning-bg); color: var(--k-warning-text); }
    .nc--succes    { background: var(--k-success-bg); color: var(--k-success-text); }
    .nc--neutre    { background: var(--k-neutral-bg); color: var(--k-neutral-text); }
  `],
})
export class NiveauConfianceComponent {
  /** Score du serveur, de 0 à 100 ; `null` s'il n'est pas encore calculé. */
  @Input({ required: true }) score!: number | null;

  readonly barres = BARRES;

  get presentation(): PresentationNiveau | null {
    return presentationNiveau(this.score);
  }
}
