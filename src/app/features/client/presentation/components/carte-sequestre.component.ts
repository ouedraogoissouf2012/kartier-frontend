import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { formaterFcfa } from '../../../../shared/format/montant-fcfa';
import {
  PresentationSequestre,
  Sequestre,
  TonSequestre,
  avertissementLitige,
  peutLiberer,
  presentationSequestre,
  repartition,
} from '../../domain/models/sequestre.model';

const ICONES: Readonly<Record<TonSequestre, string>> = {
  attente: 'hourglass_top',
  detenu: 'lock',
  regle: 'task_alt',
  neutre: 'block',
};

/**
 * Paiement sécurisé d'une demande (séquestre, backend #5) : où en sont les fonds, ce que les litiges leur imposent,
 * la libération automatique prévue, et — seulement quand le backend le permet — la libération par le client.
 * Rien ne prétend qu'un fonds existe tant que Kartier ne l'a pas reçu, ni qu'un versement est arrivé.
 */
@Component({
  selector: 'app-carte-sequestre',
  standalone: true,
  imports: [NgFor, NgIf, DatePipe, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div [class]="'cq cq--' + presentation.ton">
      <div class="cq__tete">
        <div class="cq__icone" aria-hidden="true"><mat-icon>{{ icone }}</mat-icon></div>
        <div class="cq__resume">
          <p class="cq__libelle">{{ presentation.libelle }}</p>
          <p class="cq__montant">{{ montant }}</p>
        </div>
      </div>
      <p *ngIf="presentation.explication" class="cq__explication">{{ presentation.explication }}</p>
      <p *ngIf="avertissement" class="cq__alerte" role="note">
        <mat-icon aria-hidden="true">gavel</mat-icon>{{ avertissement }}
      </p>
      <ul *ngIf="parts.length > 0" class="cq__parts" aria-label="Répartition des fonds">
        <li *ngFor="let part of parts">{{ part }}</li>
      </ul>
      <p *ngIf="sequestre.liberationAutomatiqueLe as date" class="cq__info">
        Sans signalement de votre part, les fonds seront versés au prestataire le
        <time [attr.datetime]="date">{{ date | date: "dd/MM/yyyy 'à' HH:mm" }}</time>.
      </p>
      <p *ngIf="sequestre.reglement === 'A_TRANSMETTRE'" class="cq__info">
        L’ordre de versement attend d’être transmis au prestataire de paiement.
      </p>
      <p *ngIf="sequestre.reglement === 'TRANSMIS' && sequestre.reglementTransmisLe as date" class="cq__info">
        Ordre de versement transmis au prestataire de paiement le
        <time [attr.datetime]="date">{{ date | date: "dd/MM/yyyy 'à' HH:mm" }}</time>
        (la réception des fonds n’est pas encore confirmée).
      </p>
      <div *ngIf="liberable" class="cq__liberation">
        <p class="cq__liberation-texte">
          La prestation est terminée ? Vous pouvez verser les fonds au prestataire dès maintenant.
        </p>
        <button
          mat-flat-button
          type="button"
          class="k-btn-primary cq__liberer"
          [disabled]="liberationEnCours"
          (click)="liberer.emit(sequestre)"
        >
          <mat-spinner *ngIf="liberationEnCours" diameter="16"></mat-spinner>
          <mat-icon *ngIf="!liberationEnCours" aria-hidden="true">lock_open</mat-icon>
          Libérer les fonds
        </button>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .cq {
      display: flex; flex-direction: column; gap: 10px;
      padding: 14px 16px;
      border-radius: 14px;
      border: 1px solid var(--k-card-border);
      border-left: 4px solid var(--cq-accent);
      background: var(--k-fill-2);
    }
    .cq--attente { --cq-accent: var(--k-info); --cq-tuile: var(--k-info-bg); --cq-icone: var(--k-info-text); }
    .cq--detenu  { --cq-accent: var(--k-primary-500); --cq-tuile: var(--k-primary-50); --cq-icone: var(--k-on-primary-tint-2); }
    .cq--regle   { --cq-accent: var(--k-success); --cq-tuile: var(--k-success-bg); --cq-icone: var(--k-success-text); }
    .cq--neutre  { --cq-accent: var(--k-neutral); --cq-tuile: var(--k-neutral-bg); --cq-icone: var(--k-neutral-text); }

    .cq__tete { display: flex; align-items: center; gap: 12px; }
    .cq__icone {
      width: 40px; height: 40px; flex-shrink: 0;
      border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      background: var(--cq-tuile);
      color: var(--cq-icone);
    }
    .cq__resume { min-width: 0; }
    .cq__libelle { margin: 0; font-size: 14px; font-weight: 700; color: var(--k-text-strong); }
    .cq__montant { margin: 2px 0 0; font-family: var(--fd, sans-serif); font-size: 18px; font-weight: 700; color: var(--k-text-strong); }
    .cq__explication, .cq__info { margin: 0; font-size: 13px; line-height: 1.5; color: var(--k-text-2); }
    .cq__alerte {
      margin: 0; display: flex; align-items: flex-start; gap: 6px;
      padding: 8px 10px; border-radius: 10px;
      font-size: 13px; line-height: 1.5;
      color: var(--k-text-strong); background: var(--k-warning-bg);
    }
    .cq__alerte mat-icon { font-size: 18px; width: 18px; height: 18px; flex-shrink: 0; }
    .cq__parts { margin: 0; padding-left: 20px; font-size: 13px; color: var(--k-text-strong); }
    .cq__liberation {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
      padding-top: 10px; border-top: 1px solid var(--k-divider);
    }
    .cq__liberation-texte { margin: 0; flex: 1 1 220px; font-size: 13px; color: var(--k-text-strong); }
    .cq__liberer mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .cq__liberer mat-spinner { display: inline-block; margin-right: 6px; vertical-align: middle; }
  `],
})
export class CarteSequestreComponent {
  @Input({ required: true }) sequestre!: Sequestre;
  /** Statut de la demande : les fonds ne se libèrent qu'une fois la prestation terminée. */
  @Input({ required: true }) statutDemande = '';
  @Input() liberationEnCours = false;
  @Output() readonly liberer = new EventEmitter<Sequestre>();

  get presentation(): PresentationSequestre {
    return presentationSequestre(this.sequestre);
  }

  get icone(): string {
    return ICONES[this.presentation.ton];
  }

  get montant(): string {
    return formaterFcfa(this.sequestre.montantXof);
  }

  get avertissement(): string | null {
    return avertissementLitige(this.sequestre);
  }

  get parts(): readonly string[] {
    return repartition(this.sequestre);
  }

  get liberable(): boolean {
    return peutLiberer(this.sequestre, this.statutDemande);
  }
}
