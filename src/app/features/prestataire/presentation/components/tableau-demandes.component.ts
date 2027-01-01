import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { PresentationCategorie, presentationCategorie } from '../../../../shared/categories/categorie-service';
import { evaluationOuverte } from '../../../revue/domain/models/revue-demande.model';
import {
  ActionPrestataire,
  DemandeRecue,
  StatutCible,
  TonAction,
  actionsPrestataire,
  estStatutConnu,
  libelleStatut,
} from '../../domain/models/demande-recue.model';

/** Action rapide demandée sur une ligne. */
export interface ActionDemande {
  readonly demande: DemandeRecue;
  readonly cible: StatutCible;
}

/** Ordre d'affichage des boutons : l'action principale en dernier (à droite, sous le pouce). */
const ORDRE_TON: Readonly<Record<TonAction, number>> = { danger: 0, succes: 1, principal: 2 };

/**
 * Tableau des demandes reçues, avec leurs actions rapides (et l'évaluation d'une demande terminée). Mobile d'abord : chaque ligne est une carte ; dès que la
 * place le permet (requête de conteneur, la barre latérale réduisant la largeur utile), c'est un tableau à colonnes.
 * Les rôles ARIA explicites gardent la sémantique de tableau quand l'affichage en cartes change le `display`.
 */
@Component({
  selector: 'app-tableau-demandes',
  standalone: true,
  imports: [NgFor, NgIf, DatePipe, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <table class="td" role="table">
      <caption class="td__legende">Demandes reçues</caption>
      <thead class="td__entete" role="rowgroup">
        <tr role="row">
          <th scope="col" role="columnheader">Demande</th>
          <th scope="col" role="columnheader">Client</th>
          <th scope="col" role="columnheader">Reçue le</th>
          <th scope="col" role="columnheader">Statut</th>
          <th scope="col" role="columnheader"><span class="td__masque">Actions</span></th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        <tr
          *ngFor="let d of demandes; trackBy: parIdentifiant"
          role="row"
          [class]="classesLigne(d)"
          [attr.aria-busy]="actionsEnCours.has(d.id) ? 'true' : null"
        >
          <td role="cell" class="td__c-demande">
            <div class="td__demande">
              <div class="td__icone" aria-hidden="true">{{ categorie(d).emoji }}</div>
              <div class="td__infos">
                <span class="td__titre">{{ d.titre }}</span>
                <span class="k-chip k-chip-categorie td__categorie">{{ categorie(d).libelle }}</span>
                <p *ngIf="d.description" class="td__description">{{ d.description }}</p>
                <p *ngIf="d.adresse" class="td__adresse">
                  <mat-icon aria-hidden="true">place</mat-icon>{{ d.adresse }}
                </p>
              </div>
            </div>
          </td>
          <td role="cell" class="td__c-client" data-label="Client">{{ d.clientNom }}</td>
          <td role="cell" class="td__c-date" data-label="Reçue le">
            <time [attr.datetime]="d.createdAt">{{ d.createdAt | date: "dd/MM/yyyy 'à' HH:mm" }}</time>
          </td>
          <td role="cell" class="td__c-statut">
            <span class="k-chip" [class]="'k-chip ' + classeStatut(d)">{{ statut(d) }}</span>
          </td>
          <td role="cell" class="td__c-actions" [class.td__c-actions--vide]="actions(d).length === 0 && !evaluable(d)">
            <div class="td__boutons">
              <button
                *ngIf="evaluable(d)"
                mat-stroked-button
                type="button"
                class="td__action td__action--evaluer"
                aria-haspopup="dialog"
                [attr.aria-label]="'Évaluation : ' + d.titre"
                (click)="evaluer.emit(d)"
              >
                <mat-icon aria-hidden="true">star_outline</mat-icon>
                Évaluation
              </button>
              <ng-container *ngFor="let a of actions(d)">
                <button
                  *ngIf="a.ton === 'principal'"
                  mat-flat-button
                  type="button"
                  class="k-btn-primary td__action"
                  [disabled]="actionsEnCours.has(d.id)"
                  [attr.aria-label]="a.libelle + ' : ' + d.titre"
                  (click)="action.emit({ demande: d, cible: a.cible })"
                >
                  <mat-spinner *ngIf="actionsEnCours.get(d.id) === a.cible" diameter="16"></mat-spinner>
                  <mat-icon *ngIf="actionsEnCours.get(d.id) !== a.cible" aria-hidden="true">{{ a.icone }}</mat-icon>
                  {{ a.libelle }}
                </button>
                <button
                  *ngIf="a.ton === 'succes'"
                  mat-flat-button
                  type="button"
                  class="td__action td__action--succes"
                  [disabled]="actionsEnCours.has(d.id)"
                  [attr.aria-label]="a.libelle + ' : ' + d.titre"
                  (click)="action.emit({ demande: d, cible: a.cible })"
                >
                  <mat-spinner *ngIf="actionsEnCours.get(d.id) === a.cible" diameter="16"></mat-spinner>
                  <mat-icon *ngIf="actionsEnCours.get(d.id) !== a.cible" aria-hidden="true">{{ a.icone }}</mat-icon>
                  {{ a.libelle }}
                </button>
                <button
                  *ngIf="a.ton === 'danger'"
                  mat-stroked-button
                  type="button"
                  class="td__action td__action--danger"
                  [disabled]="actionsEnCours.has(d.id)"
                  [attr.aria-label]="a.libelle + ' : ' + d.titre"
                  (click)="action.emit({ demande: d, cible: a.cible })"
                >
                  <mat-spinner *ngIf="actionsEnCours.get(d.id) === a.cible" diameter="16"></mat-spinner>
                  <mat-icon *ngIf="actionsEnCours.get(d.id) !== a.cible" aria-hidden="true">{{ a.icone }}</mat-icon>
                  {{ a.libelle }}
                </button>
              </ng-container>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  `,
  styles: [`
    :host { display: block; container: demandes / inline-size; }

    /* ── Mobile d'abord : une carte par demande ─────────────────────────────── */
    .td { display: block; width: 100%; border-collapse: collapse; }
    .td tbody { display: flex; flex-direction: column; gap: 12px; }
    .td__legende, .td__entete, .td__masque {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
    }
    .td__ligne {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas:
        "demande statut"
        "client  client"
        "date    date"
        "actions actions";
      gap: 8px 12px;
      padding: 16px;
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      border: 1px solid var(--k-card-border);
      border-left: 3px solid var(--td-accent);
      border-radius: 18px;
    }
    .td__ligne--ouverte  { --td-accent: var(--k-info); }
    .td__ligne--en_cours { --td-accent: var(--k-primary-500); }
    .td__ligne--terminee { --td-accent: var(--k-success); }
    .td__ligne--annulee  { --td-accent: var(--k-neutral); }

    .td__ligne > td { display: block; padding: 0; }
    .td__ligne > .td__c-demande { grid-area: demande; min-width: 0; }
    .td__ligne > .td__c-statut  { grid-area: statut; justify-self: end; }
    .td__ligne > .td__c-client  { grid-area: client; }
    .td__ligne > .td__c-date    { grid-area: date; }
    .td__ligne > .td__c-actions { grid-area: actions; }
    .td__ligne > .td__c-actions--vide { display: none; }
    .td__c-client, .td__c-date { font-size: 13px; color: var(--k-text-strong); }
    .td__c-client::before, .td__c-date::before {
      content: attr(data-label) " : ";
      color: var(--k-text-2);
    }

    .td__demande { display: flex; gap: 12px; min-width: 0; }
    .td__icone {
      width: 44px; height: 44px; flex-shrink: 0;
      border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      font-size: 22px;
      background: var(--k-cat-bg);
    }
    .td__infos { min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
    .td__titre {
      font-family: var(--fd);
      font-size: 15px;
      font-weight: 700;
      line-height: 1.3;
      color: var(--k-text-strong);
      overflow-wrap: anywhere;
    }
    .td__categorie { font-size: 11px; padding: 2px 10px; }
    .td__description, .td__adresse { margin: 0; font-size: 13px; line-height: 1.5; color: var(--k-text-2); }
    .td__description {
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    }
    .td__adresse { display: flex; align-items: center; gap: 4px; }
    .td__adresse mat-icon { font-size: 15px; width: 15px; height: 15px; flex-shrink: 0; }

    .td__boutons { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
    .td__action mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .td__action mat-spinner { display: inline-block; margin-right: 6px; vertical-align: middle; }
    .td__action--succes {
      --mdc-filled-button-container-color: var(--k-success-dk);
      --mdc-filled-button-label-text-color: var(--k-on-success);
    }
    .td__action--danger {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }
    .td__action--evaluer {
      --mdc-outlined-button-label-text-color: var(--k-on-primary-tint-2);
      --mdc-outlined-button-outline-color: var(--k-on-primary-tint-2);
    }

    /* ── Assez de place : un tableau à colonnes ─────────────────────────────── */
    @container demandes (min-width: 760px) {
      .td {
        display: table;
        background: var(--k-card);
        backdrop-filter: var(--k-glass-blur);
        border: 1px solid var(--k-card-border);
        border-radius: 18px;
        border-collapse: separate;
        border-spacing: 0;
        overflow: hidden;
      }
      .td__entete {
        display: table-header-group;
        position: static; width: auto; height: auto; margin: 0;
        overflow: visible; clip: auto; white-space: normal;
      }
      .td tbody { display: table-row-group; }
      .td__entete tr, .td__ligne { display: table-row; }
      .td__entete th {
        display: table-cell;
        padding: 12px 16px;
        text-align: left;
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--k-text-2);
        background: var(--k-fill-2);
        border-bottom: 1px solid var(--k-divider);
      }
      .td__ligne { padding: 0; border: 0; border-radius: 0; background: none; backdrop-filter: none; }
      .td__ligne > td,
      .td__ligne > .td__c-actions--vide {
        display: table-cell;
        padding: 14px 16px;
        vertical-align: middle;
        border-bottom: 1px solid var(--k-divider);
      }
      .td__ligne:last-child > td { border-bottom: 0; }
      .td__ligne > .td__c-demande { box-shadow: inset 3px 0 0 var(--td-accent); }
      .td__c-client::before, .td__c-date::before { content: none; }
      .td__ligne > .td__c-date, .td__ligne > .td__c-statut, .td__ligne > .td__c-actions { white-space: nowrap; }
      .td__boutons { flex-wrap: nowrap; }
    }
  `],
})
export class TableauDemandesComponent {
  @Input({ required: true }) demandes: readonly DemandeRecue[] = [];
  /** Demandes dont un changement de statut attend la réponse du serveur, avec le statut visé. */
  @Input() actionsEnCours: ReadonlyMap<string, StatutCible> = new Map();
  @Output() readonly action = new EventEmitter<ActionDemande>();
  /** Ouvrir l'évaluation (revue en double aveugle) d'une demande terminée. */
  @Output() readonly evaluer = new EventEmitter<DemandeRecue>();

  parIdentifiant(_: number, demande: DemandeRecue): string {
    return demande.id;
  }

  categorie(demande: DemandeRecue): PresentationCategorie {
    return presentationCategorie(demande.categorie);
  }

  statut(demande: DemandeRecue): string {
    return libelleStatut(demande.statut);
  }

  /** Puce du design system du statut ; un statut inconnu prend la puce neutre. */
  classeStatut(demande: DemandeRecue): string {
    return estStatutConnu(demande.statut) ? `k-chip-${demande.statut.toLowerCase()}` : 'k-chip-annulee';
  }

  classesLigne(demande: DemandeRecue): string {
    const statut = estStatutConnu(demande.statut) ? demande.statut.toLowerCase() : 'annulee';
    return `td__ligne td__ligne--${statut} ${this.categorie(demande).classe}`;
  }

  /** Une demande terminée s'évalue : ce que la boîte propose (noter, attendre, lire) vient du serveur. */
  evaluable(demande: DemandeRecue): boolean {
    return evaluationOuverte(demande.statut);
  }

  actions(demande: DemandeRecue): readonly ActionPrestataire[] {
    return [...actionsPrestataire(demande.statut)].sort((a, b) => ORDRE_TON[a.ton] - ORDRE_TON[b.ton]);
  }
}
