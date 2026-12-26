import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { NgIf } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { EtatChargement } from '../../../../shared/etat/etat-chargement';
import { PresentationTrustScore, ResumeTrustScore, presentationTrustScore } from '../../domain/models/trust-score.model';

/**
 * Trust Score d'un prestataire dans l'annuaire : le score du serveur sur 100, la part des critères sur laquelle il
 * repose, ou « Non calculé ». Une seule couleur, celle de la marque : aucun seuil de jugement n'est défini.
 */
@Component({
  selector: 'app-badge-trust-score',
  standalone: true,
  imports: [NgIf, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span *ngIf="etat.statut === 'chargement'" class="bt__attente">
      <mat-spinner diameter="14" aria-hidden="true"></mat-spinner>
      Calcul…
    </span>

    <span *ngIf="etat.statut === 'erreur'" class="bt__erreur">
      <span class="k-chip bt bt--neutre">Indisponible</span>
      <button
        mat-icon-button
        type="button"
        class="bt__relancer"
        [attr.aria-label]="'Relancer le calcul du Trust Score de ' + nom"
        [title]="'Relancer le calcul'"
        (click)="reessayer.emit()"
      >
        <mat-icon aria-hidden="true">refresh</mat-icon>
      </button>
    </span>

    <ng-container *ngIf="presentation as p">
      <span class="k-chip bt" [class.bt--calcule]="p.calcule" [class.bt--neutre]="!p.calcule">
        <mat-icon class="bt__icone" aria-hidden="true">shield</mat-icon>
        <ng-container *ngIf="p.calcule; else nonCalcule">
          <span class="bt__valeur" aria-hidden="true">{{ p.valeur }}</span>
          <span class="bt__sur" aria-hidden="true">/100</span>
          <span class="bt__masque">{{ p.libelleAccessible }}</span>
        </ng-container>
        <ng-template #nonCalcule>{{ p.valeur }}</ng-template>
      </span>
      <span *ngIf="p.detail" class="bt__detail">{{ p.detail }}</span>
    </ng-container>
  `,
  styles: [`
    :host { display: inline-flex; flex-direction: column; align-items: flex-start; gap: 4px; }
    .bt { gap: 4px; padding: 3px 10px 3px 7px; font-size: 12px; font-weight: 700; }
    .bt__icone { font-size: 15px; width: 15px; height: 15px; }
    .bt--calcule { background: var(--k-primary-50); color: var(--k-on-primary-tint); }
    .bt--neutre  { background: var(--k-neutral-bg); color: var(--k-neutral-text); }
    .bt__valeur { font-size: 14px; font-weight: 800; letter-spacing: -0.02em; }
    .bt__sur { font-weight: 600; }
    .bt__detail { font-size: 12px; color: var(--k-text-2); }
    .bt__attente { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--k-text-2); }
    .bt__erreur { display: inline-flex; align-items: center; gap: 2px; }
    .bt__relancer { --mdc-icon-button-icon-color: var(--k-text-2); --mdc-icon-button-state-layer-size: 36px; padding: 6px; }
    .bt__relancer mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .bt__masque {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
    }
  `],
})
export class BadgeTrustScoreComponent {
  @Input({ required: true }) etat!: EtatChargement<ResumeTrustScore>;
  /** Nom du prestataire, pour nommer le bouton de relance. */
  @Input({ required: true }) nom = '';
  @Output() readonly reessayer = new EventEmitter<void>();

  get presentation(): PresentationTrustScore | null {
    return this.etat.statut === 'pret' ? presentationTrustScore(this.etat.donnees) : null;
  }
}
