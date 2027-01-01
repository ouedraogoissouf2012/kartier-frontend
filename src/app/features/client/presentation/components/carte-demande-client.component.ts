import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { DatePipe, NgIf } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { PresentationCategorie, presentationCategorie } from '../../../../shared/categories/categorie-service';
import { evaluationOuverte } from '../../../revue/domain/models/revue-demande.model';
import { suffixeStatut } from '../../../../shared/demandes/statut-demande';
import {
  DemandeClient,
  EtapeSuivi,
  etapesSuivi,
  libelleStatutClient,
  peutEtreAnnulee,
} from '../../domain/models/demande-client.model';
import { FriseStatutComponent } from './frise-statut.component';

/**
 * Carte d'une demande du client : catégorie, prestataire, statut coloré, frise du parcours, et les actions du client
 * (annuler tant que la demande est ouverte ; ouvrir l'évaluation d'une demande terminée ; déplier le suivi des devis et
 * du paiement, projeté par la page).
 */
@Component({
  selector: 'app-carte-demande-client',
  standalone: true,
  imports: [NgIf, DatePipe, MatButtonModule, MatIconModule, MatProgressSpinnerModule, FriseStatutComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article [class]="classes" [attr.aria-labelledby]="'cdc-titre-' + demande.id" [attr.aria-busy]="annulationEnCours ? 'true' : null">
      <div class="cdc__tete">
        <div class="cdc__icone" aria-hidden="true">{{ categorie.emoji }}</div>
        <div class="cdc__infos">
          <h2 class="cdc__titre" [id]="'cdc-titre-' + demande.id">{{ demande.titre }}</h2>
          <p class="cdc__meta">
            <span class="k-chip k-chip-categorie cdc__categorie">{{ categorie.libelle }}</span>
            <span class="cdc__prestataire">{{ demande.prestataireNom ?? 'Sans prestataire désigné' }}</span>
          </p>
        </div>
        <span [class]="'k-chip cdc__statut k-chip-' + suffixe"><span class="cdc__masque">Statut : </span>{{ statut }}</span>
      </div>

      <div *ngIf="demande.description || demande.adresse" class="cdc__details">
        <p *ngIf="demande.description" class="cdc__description">{{ demande.description }}</p>
        <p *ngIf="demande.adresse" class="cdc__adresse"><mat-icon aria-hidden="true">place</mat-icon>{{ demande.adresse }}</p>
      </div>

      <app-frise-statut class="cdc__frise" [etapes]="etapes"></app-frise-statut>

      <div class="cdc__pied">
        <p *ngIf="demande.createdAt" class="cdc__envoi">
          Envoyée le <time [attr.datetime]="demande.createdAt">{{ demande.createdAt | date: "dd/MM/yyyy 'à' HH:mm" }}</time>
        </p>
        <div class="cdc__actions">
          <button
            *ngIf="annulable"
            mat-stroked-button
            type="button"
            class="cdc__annuler"
            [disabled]="annulationEnCours"
            [attr.aria-label]="'Annuler la demande : ' + demande.titre"
            (click)="annuler.emit(demande)"
          >
            <mat-spinner *ngIf="annulationEnCours" diameter="16"></mat-spinner>
            <mat-icon *ngIf="!annulationEnCours" aria-hidden="true">close</mat-icon>
            Annuler la demande
          </button>
          <button
            *ngIf="evaluable"
            mat-stroked-button
            type="button"
            class="cdc__evaluer"
            aria-haspopup="dialog"
            [attr.aria-label]="'Évaluation : ' + demande.titre"
            (click)="evaluer.emit(demande)"
          >
            <mat-icon aria-hidden="true">star_outline</mat-icon>
            Évaluation
          </button>
          <button
            mat-button
            type="button"
            class="cdc__basculer"
            [attr.aria-expanded]="ouverte"
            [attr.aria-controls]="'cdc-suivi-' + demande.id"
            (click)="basculer.emit(demande)"
          >
            <mat-icon aria-hidden="true">{{ ouverte ? 'expand_less' : 'expand_more' }}</mat-icon>
            {{ ouverte ? 'Masquer le suivi' : 'Devis et paiement' }}
          </button>
        </div>
      </div>

      <div class="cdc__suivi" [id]="'cdc-suivi-' + demande.id" [hidden]="!ouverte">
        <ng-content></ng-content>
      </div>
    </article>
  `,
  styles: [`
    :host { display: block; }
    .cdc {
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding: 16px;
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      border: 1px solid var(--k-card-border);
      border-left: 4px solid var(--cdc-accent);
      border-radius: 18px;
    }
    .cdc--ouverte  { --cdc-accent: var(--k-info); }
    .cdc--en_cours { --cdc-accent: var(--k-primary-500); }
    .cdc--terminee { --cdc-accent: var(--k-success); }
    .cdc--annulee  { --cdc-accent: var(--k-neutral); }

    .cdc__tete { display: flex; align-items: flex-start; gap: 12px; }
    .cdc__icone {
      width: 44px; height: 44px; flex-shrink: 0;
      border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      font-size: 22px;
      background: var(--k-cat-bg);
    }
    .cdc__infos { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
    .cdc__titre {
      margin: 0;
      font-family: var(--fd, sans-serif);
      font-size: 16px;
      font-weight: 700;
      line-height: 1.3;
      color: var(--k-text-strong);
      overflow-wrap: anywhere;
    }
    .cdc__meta { margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; font-size: 13px; color: var(--k-text-2); }
    .cdc__categorie { font-size: 11px; padding: 2px 10px; }
    .cdc__prestataire { overflow-wrap: anywhere; }
    .cdc__statut { flex-shrink: 0; }

    .cdc__details { display: flex; flex-direction: column; gap: 6px; }
    .cdc__description, .cdc__adresse { margin: 0; font-size: 13px; line-height: 1.5; color: var(--k-text-2); }
    .cdc__description { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .cdc__adresse { display: flex; align-items: center; gap: 4px; overflow-wrap: anywhere; }
    .cdc__adresse mat-icon { font-size: 15px; width: 15px; height: 15px; flex-shrink: 0; }

    .cdc__frise { padding: 12px 4px; border-top: 1px solid var(--k-divider); border-bottom: 1px solid var(--k-divider); }

    .cdc__pied { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; }
    .cdc__envoi { margin: 0; font-size: 12px; color: var(--k-text-2); }
    .cdc__actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-left: auto; }
    .cdc__actions mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .cdc__annuler mat-spinner { display: inline-block; margin-right: 6px; vertical-align: middle; }
    /* Libellés de boutons Material lisibles (AA) dans les deux thèmes (#32). */
    .cdc__annuler {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }
    .cdc__basculer { --mdc-text-button-label-text-color: var(--k-on-primary-tint-2); }
    .cdc__evaluer {
      --mdc-outlined-button-label-text-color: var(--k-on-primary-tint-2);
      --mdc-outlined-button-outline-color: var(--k-on-primary-tint-2);
    }

    .cdc__suivi:not([hidden]) { padding-top: 14px; border-top: 1px solid var(--k-divider); }
    .cdc__masque {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
    }

    @media (min-width: 640px) {
      .cdc { padding: 18px 20px; }
    }
  `],
})
export class CarteDemandeClientComponent {
  @Input({ required: true }) demande!: DemandeClient;
  /** Suivi (devis et paiement) déplié. */
  @Input() ouverte = false;
  /** Annulation en attente de la réponse du serveur : le bouton est bloqué (pas de double envoi). */
  @Input() annulationEnCours = false;
  @Output() readonly annuler = new EventEmitter<DemandeClient>();
  @Output() readonly basculer = new EventEmitter<DemandeClient>();
  /** Ouvrir l'évaluation (revue en double aveugle) d'une demande terminée. */
  @Output() readonly evaluer = new EventEmitter<DemandeClient>();

  get categorie(): PresentationCategorie {
    return presentationCategorie(this.demande.categorie);
  }

  get suffixe(): string {
    return suffixeStatut(this.demande.statut);
  }

  get classes(): string {
    return `cdc cdc--${this.suffixe} ${this.categorie.classe}`;
  }

  get statut(): string {
    return libelleStatutClient(this.demande.statut);
  }

  get etapes(): readonly EtapeSuivi[] {
    return etapesSuivi(this.demande);
  }

  get annulable(): boolean {
    return peutEtreAnnulee(this.demande.statut);
  }

  /** Une demande terminée s'évalue : ce que la boîte propose (noter, attendre, lire) vient du serveur. */
  get evaluable(): boolean {
    return evaluationOuverte(this.demande.statut);
  }
}
