import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { DatePipe, NgIf } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { EtatChargement } from '../../../../shared/etat/etat-chargement';
import { DossierKyc, PresentationKyc, presentationKyc } from '../../domain/models/dossier-kyc.model';

/**
 * Statut de la pièce d'identité d'un prestataire (KYC) dans l'annuaire : puce colorée, date utile (soumission d'une
 * pièce en attente, décision sinon) et motif d'un refus. Un échec de lecture des dossiers est dit tel quel : jamais
 * « non soumise » par défaut.
 */
@Component({
  selector: 'app-badge-kyc',
  standalone: true,
  imports: [NgIf, DatePipe, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span *ngIf="etat.statut === 'chargement'" class="bk__attente">
      <span class="bk__squelette" aria-hidden="true"></span>
      <span class="bk__masque">Pièce d’identité : chargement…</span>
    </span>

    <span *ngIf="etat.statut === 'erreur'" class="k-chip bk bk--neutre">
      <mat-icon class="bk__icone" aria-hidden="true">help_outline</mat-icon>
      Indisponible
    </span>

    <ng-container *ngIf="dossier as d">
      <span [class]="'k-chip bk bk--' + presentation(d).ton">
        <mat-icon class="bk__icone" aria-hidden="true">{{ presentation(d).icone }}</mat-icon>
        {{ presentation(d).libelle }}
      </span>
      <span *ngIf="dateUtile(d) as date" class="bk__detail">
        {{ d.statut === 'PENDING' ? 'soumise le' : 'le' }}
        <time [attr.datetime]="date">{{ date | date: 'dd/MM/yyyy' }}</time>
      </span>
      <span *ngIf="d.statut === 'REJECTED' && d.motifRefus" class="bk__motif">Motif : {{ d.motifRefus }}</span>
    </ng-container>
  `,
  styles: [`
    :host { display: inline-flex; flex-direction: column; align-items: flex-start; gap: 4px; min-width: 0; }
    .bk { gap: 4px; padding: 3px 10px 3px 7px; font-size: 12px; font-weight: 700; }
    .bk__icone { font-size: 15px; width: 15px; height: 15px; }
    .bk--attente { background: var(--k-warning-bg); color: var(--k-warning-text); }
    .bk--succes  { background: var(--k-success-bg); color: var(--k-success-text); }
    .bk--danger  { background: var(--k-danger-bg);  color: var(--k-danger-strong); box-shadow: inset 0 0 0 1px var(--k-danger-border); }
    .bk--neutre  { background: var(--k-neutral-bg); color: var(--k-neutral-text); }
    .bk__detail { font-size: 12px; color: var(--k-text-2); }
    .bk__motif {
      max-width: 240px;
      font-size: 12px;
      line-height: 1.4;
      color: var(--k-text-2);
      overflow-wrap: anywhere;
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    }
    .bk__attente { display: inline-flex; }
    .bk__squelette { display: block; width: 84px; height: 22px; border-radius: 20px; background: var(--k-fill); }
    .bk__masque {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
    }
  `],
})
export class BadgeKycComponent {
  @Input({ required: true }) etat!: EtatChargement<DossierKyc>;

  get dossier(): DossierKyc | null {
    return this.etat.statut === 'pret' ? this.etat.donnees : null;
  }

  presentation(dossier: DossierKyc): PresentationKyc {
    return presentationKyc(dossier.statut);
  }

  /** Date de soumission d'une pièce en attente, de décision sinon ; `null` si le serveur ne la donne pas. */
  dateUtile(dossier: DossierKyc): string | null {
    if (dossier.statut === 'PENDING') {
      return dossier.soumisLe;
    }
    return dossier.statut === 'APPROVED' || dossier.statut === 'REJECTED' ? dossier.decideLe : null;
  }
}
