import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { DatePipe, LowerCasePipe, NgFor, NgIf } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { formaterFcfa } from '../../../../shared/format/montant-fcfa';
import {
  ActionsDevis,
  Devis,
  PresentationStatutDevis,
  actionsDevis,
  estExpire,
  presentationStatutDevis,
} from '../../domain/models/devis.model';

/** Action demandée sur un devis. */
export type ActionSurDevis = 'accepter' | 'refuser';

/** Action en attente de la réponse du serveur. */
export interface ActionDevisEnCours {
  readonly devisId: string;
  readonly action: ActionSurDevis;
}

/**
 * Devis d'une demande, du plus récent au plus ancien (ordre du serveur) : montant, description, statut, échéance, et
 * les décisions que le client peut prendre (règles du backend reprises par `actionsDevis`). Pendant une décision,
 * tous les boutons sont bloqués : deux décisions ne partent jamais en même temps.
 */
@Component({
  selector: 'app-liste-devis',
  standalone: true,
  imports: [NgFor, NgIf, DatePipe, LowerCasePipe, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="ld">
      <li *ngFor="let d of devis; trackBy: parIdentifiant" class="ld__devis" [class.ld__devis--clos]="d.statut !== 'PROPOSE'">
        <div class="ld__tete">
          <p class="ld__montant">{{ montant(d) }}</p>
          <span [class]="'k-chip ld__statut k-chip-' + presentation(d).puce">{{ presentation(d).libelle }}</span>
        </div>
        <p class="ld__description">{{ d.description }}</p>
        <p class="ld__dates">
          Proposé le <time [attr.datetime]="d.proposeLe">{{ d.proposeLe | date: "dd/MM/yyyy 'à' HH:mm" }}</time>
          <span *ngIf="echeance(d) === 'valable'"> · valable jusqu’au
            <time [attr.datetime]="d.expireLe">{{ d.expireLe | date: "dd/MM/yyyy 'à' HH:mm" }}</time></span>
          <span *ngIf="echeance(d) === 'expire'"> · expiré le
            <time [attr.datetime]="d.expireLe">{{ d.expireLe | date: "dd/MM/yyyy 'à' HH:mm" }}</time></span>
          <span *ngIf="echeance(d) === 'clos' && d.clotureLe"> · {{ presentation(d).libelle | lowercase }} le
            <time [attr.datetime]="d.clotureLe">{{ d.clotureLe | date: "dd/MM/yyyy 'à' HH:mm" }}</time></span>
        </p>
        <div *ngIf="actions(d).accepter || actions(d).refuser" class="ld__actions">
          <button
            *ngIf="actions(d).refuser"
            mat-stroked-button
            type="button"
            class="ld__refuser"
            [disabled]="enCours !== null"
            [attr.aria-label]="'Refuser le devis de ' + montant(d)"
            (click)="refuser.emit(d)"
          >
            <mat-spinner *ngIf="estEnCours(d, 'refuser')" diameter="16"></mat-spinner>
            Refuser
          </button>
          <button
            *ngIf="actions(d).accepter"
            mat-flat-button
            type="button"
            class="k-btn-primary ld__accepter"
            [disabled]="enCours !== null"
            [attr.aria-label]="'Accepter le devis de ' + montant(d)"
            (click)="accepter.emit(d)"
          >
            <mat-spinner *ngIf="estEnCours(d, 'accepter')" diameter="16"></mat-spinner>
            <mat-icon *ngIf="!estEnCours(d, 'accepter')" aria-hidden="true">check</mat-icon>
            Accepter le devis
          </button>
        </div>
      </li>
    </ul>
  `,
  styles: [`
    :host { display: block; }
    .ld { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
    .ld__devis {
      display: flex; flex-direction: column; gap: 8px;
      padding: 14px 16px;
      border-radius: 14px;
      border: 1px solid var(--k-card-border);
      background: var(--k-fill-2);
    }
    .ld__devis--clos .ld__montant { color: var(--k-text-2); }
    .ld__tete { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
    .ld__montant {
      margin: 0; font-family: var(--fd, sans-serif); font-size: 18px; font-weight: 700;
      letter-spacing: -0.02em; color: var(--k-text-strong);
    }
    .ld__description { margin: 0; font-size: 13px; line-height: 1.5; color: var(--k-text-strong); white-space: pre-line; overflow-wrap: anywhere; }
    .ld__dates { margin: 0; font-size: 12px; color: var(--k-text-2); }
    .ld__actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
    .ld__actions mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .ld__actions mat-spinner { display: inline-block; margin-right: 6px; vertical-align: middle; }
    .ld__refuser {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }
  `],
})
export class ListeDevisComponent {
  @Input({ required: true }) devis: readonly Devis[] = [];
  /** Statut de la demande : un devis ne s'accepte plus sur une demande terminée ou annulée. */
  @Input({ required: true }) statutDemande = '';
  /** Instant de référence pour l'expiration (horloge injectée par la page). */
  @Input({ required: true }) maintenant!: Date;
  @Input() enCours: ActionDevisEnCours | null = null;
  @Output() readonly accepter = new EventEmitter<Devis>();
  @Output() readonly refuser = new EventEmitter<Devis>();

  parIdentifiant(_: number, devis: Devis): string {
    return devis.id;
  }

  montant(devis: Devis): string {
    return formaterFcfa(devis.montantXof);
  }

  presentation(devis: Devis): PresentationStatutDevis {
    return presentationStatutDevis(devis, this.maintenant);
  }

  actions(devis: Devis): ActionsDevis {
    return actionsDevis(devis, this.statutDemande, this.maintenant);
  }

  echeance(devis: Devis): 'valable' | 'expire' | 'clos' {
    if (devis.statut !== 'PROPOSE') {
      return 'clos';
    }
    return estExpire(devis, this.maintenant) ? 'expire' : 'valable';
  }

  estEnCours(devis: Devis, action: ActionSurDevis): boolean {
    return this.enCours !== null && this.enCours.devisId === devis.id && this.enCours.action === action;
  }
}
