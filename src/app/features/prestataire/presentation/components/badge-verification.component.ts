import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgClass, NgIf } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { EtatChargement } from '../../../../shared/etat/etat-chargement';
import { DossierKyc, PresentationVerification, presentationVerification } from '../../domain/models/verification.model';

const STATUT_INDISPONIBLE: PresentationVerification = {
  verifie: false,
  libelle: 'Vérification : statut indisponible',
  icone: 'help_outline',
  ton: 'neutre',
};

/**
 * Badge de vérification d'identité (KYC), posé sur le héros du profil (zone « chrome », sombre dans les deux thèmes).
 * « Identité vérifiée » n'apparaît qu'après validation de la pièce par l'équipe.
 */
@Component({
  selector: 'app-badge-verification',
  standalone: true,
  imports: [NgIf, NgClass, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span *ngIf="presentation as p" class="k-chip bv" [ngClass]="'bv--' + p.ton">
      <mat-icon class="bv__icone" aria-hidden="true">{{ p.icone }}</mat-icon>
      {{ p.libelle }}
    </span>
  `,
  styles: [`
    :host { display: inline-flex; }
    .bv {
      gap: 4px;
      padding: 3px 10px 3px 7px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.02em;
    }
    .bv__icone { font-size: 14px; width: 14px; height: 14px; }
    .bv--succes { background: rgba(var(--k-success-rgb), 0.16); color: var(--k-success-on-chrome); }
    .bv--info   { background: rgba(var(--k-info-rgb), 0.16);    color: var(--k-info-400); }
    .bv--neutre { background: rgba(var(--k-on-chrome-rgb), 0.08); color: rgba(var(--k-on-chrome-rgb), 0.72); }
  `],
})
export class BadgeVerificationComponent {
  @Input({ required: true }) etat!: EtatChargement<DossierKyc>;

  get presentation(): PresentationVerification | null {
    switch (this.etat.statut) {
      case 'chargement':
        return null;
      case 'erreur':
        return STATUT_INDISPONIBLE;
      case 'pret':
        return presentationVerification(this.etat.donnees.statut);
    }
  }
}
