import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AvatarComponent } from '../../../../shared/avatar/avatar.component';
import { EtatChargement } from '../../../../shared/etat/etat-chargement';
import {
  Compte,
  PresentationRole,
  estPrestataire,
  peutBasculerActivation,
  peutBasculerVerification,
  presentationRole,
} from '../../domain/models/compte.model';
import { DossierKyc, peutExaminer } from '../../domain/models/dossier-kyc.model';
import { ResumeTrustScore } from '../../domain/models/trust-score.model';
import { BadgeKycComponent } from './badge-kyc.component';
import { BadgeTrustScoreComponent } from './badge-trust-score.component';

/** Une ligne de l'annuaire : le compte et, pour un prestataire, ses signaux de confiance (chacun avec son état). */
export interface LigneCompte {
  readonly compte: Compte;
  /** Pièce d'identité ; `null` si elle ne concerne pas le compte (pas un prestataire). */
  readonly kyc: EtatChargement<DossierKyc> | null;
  /** Trust Score ; `null` si non applicable. */
  readonly trustScore: EtatChargement<ResumeTrustScore> | null;
}

/** Action en cours sur un compte, en attente de la réponse du serveur. */
export type ActionCompte = 'activation' | 'verification';

/** Demande d'examen d'une pièce en attente. */
export interface ExamenDemande {
  readonly compte: Compte;
  readonly dossier: DossierKyc;
}

/**
 * Annuaire des comptes. Mobile d'abord : chaque compte est une carte ; dès que la place le permet (requête de
 * conteneur ≥ 920 px, la barre latérale réduisant la largeur utile), c'est un tableau à en-tête teinté de la couleur de marque,
 * dont les lignes réagissent au survol. Les rôles ARIA explicites gardent la sémantique de tableau quand l'affichage en
 * cartes change le `display`. Chaque action est posée à côté de l'état qu'elle change.
 */
@Component({
  selector: 'app-tableau-comptes',
  standalone: true,
  imports: [
    NgFor, NgIf, DatePipe, MatButtonModule, MatIconModule, MatProgressSpinnerModule,
    AvatarComponent, BadgeKycComponent, BadgeTrustScoreComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <table class="tc" role="table">
      <caption class="tc__masque">Comptes de la plateforme</caption>
      <thead class="tc__entete" role="rowgroup">
        <tr role="row">
          <th scope="col" role="columnheader">Utilisateur</th>
          <th scope="col" role="columnheader">Rôle</th>
          <th scope="col" role="columnheader">Pièce d’identité</th>
          <th scope="col" role="columnheader">Vérification</th>
          <th scope="col" role="columnheader">Trust Score</th>
          <th scope="col" role="columnheader">Compte</th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        <tr
          *ngFor="let l of lignes; trackBy: parIdentifiant"
          role="row"
          class="tc__ligne"
          [class.tc__ligne--desactivee]="!l.compte.actif"
          [attr.aria-busy]="actionsEnCours.has(l.compte.id) ? 'true' : null"
        >
          <td role="cell" class="tc__c-utilisateur">
            <div class="tc__utilisateur">
              <app-avatar class="tc__avatar" [nom]="l.compte.nom" [photoUrl]="null"></app-avatar>
              <div class="tc__identite">
                <span class="tc__nom">{{ l.compte.nom }}</span>
                <span class="tc__courriel">{{ l.compte.email }}</span>
                <span *ngIf="l.compte.telephone" class="tc__telephone">{{ l.compte.telephone }}</span>
                <span *ngIf="l.compte.createdAt" class="tc__inscription">
                  Inscrit le <time [attr.datetime]="l.compte.createdAt">{{ l.compte.createdAt | date: 'dd/MM/yyyy' }}</time>
                </span>
              </div>
              <button
                *ngIf="prestataire(l.compte)"
                mat-icon-button
                type="button"
                class="tc__profil"
                title="Profil public"
                [attr.aria-label]="'Voir le profil public de ' + l.compte.nom"
                (click)="profil.emit(l.compte)"
              >
                <mat-icon aria-hidden="true">storefront</mat-icon>
              </button>
            </div>
          </td>

          <td role="cell" class="tc__c-role">
            <span [class]="'k-chip tc__role tc__role--' + role(l.compte).ton">{{ role(l.compte).libelle }}</span>
          </td>

          <td role="cell" class="tc__c-kyc" data-label="Pièce d’identité" [class.tc__sans-objet]="l.kyc === null">
            <div *ngIf="l.kyc as kyc; else sansObjet" class="tc__cellule">
              <app-badge-kyc [etat]="kyc"></app-badge-kyc>
              <button
                *ngIf="dossierExaminable(kyc) as dossier"
                mat-flat-button
                type="button"
                class="tc__action tc__action--examiner"
                [disabled]="actionsEnCours.has(l.compte.id)"
                [attr.aria-label]="'Examiner la pièce d’identité de ' + l.compte.nom"
                (click)="examiner.emit({ compte: l.compte, dossier: dossier })"
              >
                <mat-icon aria-hidden="true">fact_check</mat-icon>
                Examiner
              </button>
            </div>
          </td>

          <td role="cell" class="tc__c-verification" data-label="Vérification" [class.tc__sans-objet]="!verifiable(l.compte)">
            <div *ngIf="verifiable(l.compte); else sansObjet" class="tc__cellule">
              <span class="k-chip tc__etat" [class.tc__etat--succes]="l.compte.verifie" [class.tc__etat--neutre]="!l.compte.verifie">
                <mat-icon *ngIf="l.compte.verifie" class="tc__etat-icone" aria-hidden="true">verified</mat-icon>
                {{ l.compte.verifie ? 'Vérifié' : 'Non vérifié' }}
              </span>
              <button
                mat-stroked-button
                type="button"
                class="tc__action tc__action--secondaire"
                [disabled]="actionsEnCours.has(l.compte.id)"
                [attr.aria-label]="(l.compte.verifie ? 'Retirer la vérification de ' : 'Marquer comme vérifié : ') + l.compte.nom"
                (click)="verification.emit(l.compte)"
              >
                <mat-spinner *ngIf="actionsEnCours.get(l.compte.id) === 'verification'" diameter="16"></mat-spinner>
                {{ l.compte.verifie ? 'Retirer' : 'Vérifier' }}
              </button>
            </div>
          </td>

          <td role="cell" class="tc__c-trust" data-label="Trust Score" [class.tc__sans-objet]="l.trustScore === null">
            <app-badge-trust-score
              *ngIf="l.trustScore as trustScore; else sansObjet"
              [etat]="trustScore"
              [nom]="l.compte.nom"
              (reessayer)="relancerTrustScore.emit(l.compte.id)"
            ></app-badge-trust-score>
          </td>

          <td role="cell" class="tc__c-compte" data-label="Compte">
            <div class="tc__cellule">
              <span class="k-chip tc__etat" [class.tc__etat--succes]="l.compte.actif" [class.tc__etat--danger]="!l.compte.actif">
                <mat-icon *ngIf="!l.compte.actif" class="tc__etat-icone" aria-hidden="true">block</mat-icon>
                {{ l.compte.actif ? 'Actif' : 'Désactivé' }}
              </span>
              <button
                *ngIf="activable(l.compte) && l.compte.actif"
                mat-stroked-button
                type="button"
                class="tc__action tc__action--danger"
                [disabled]="actionsEnCours.has(l.compte.id)"
                [attr.aria-label]="'Désactiver le compte de ' + l.compte.nom"
                (click)="activation.emit(l.compte)"
              >
                <mat-spinner *ngIf="actionsEnCours.get(l.compte.id) === 'activation'" diameter="16"></mat-spinner>
                <mat-icon *ngIf="actionsEnCours.get(l.compte.id) !== 'activation'" aria-hidden="true">block</mat-icon>
                Désactiver
              </button>
              <button
                *ngIf="activable(l.compte) && !l.compte.actif"
                mat-flat-button
                type="button"
                class="tc__action tc__action--succes"
                [disabled]="actionsEnCours.has(l.compte.id)"
                [attr.aria-label]="'Réactiver le compte de ' + l.compte.nom"
                (click)="activation.emit(l.compte)"
              >
                <mat-spinner *ngIf="actionsEnCours.get(l.compte.id) === 'activation'" diameter="16"></mat-spinner>
                <mat-icon *ngIf="actionsEnCours.get(l.compte.id) !== 'activation'" aria-hidden="true">check_circle</mat-icon>
                Réactiver
              </button>
              <span *ngIf="!activable(l.compte)" class="tc__protege">Non modifiable</span>
            </div>
          </td>
        </tr>
      </tbody>
    </table>

    <ng-template #sansObjet>
      <span class="tc__vide" aria-hidden="true">—</span>
      <span class="tc__masque">Sans objet</span>
    </ng-template>
  `,
  styles: [`
    :host { display: block; container: comptes / inline-size; }

    .tc__masque, .tc__entete {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
    }

    /* ── Mobile d'abord : une carte par compte ─────────────────────────────── */
    .tc { display: block; width: 100%; border-collapse: collapse; }
    .tc tbody { display: flex; flex-direction: column; gap: 12px; }
    .tc__ligne {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas:
        "utilisateur  role"
        "kyc          kyc"
        "verification verification"
        "trust        trust"
        "compte       compte";
      gap: 10px 12px;
      padding: 16px;
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      border: 1px solid var(--k-card-border);
      border-radius: 18px;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .tc__ligne:hover, .tc__ligne:focus-within {
      border-color: rgba(var(--k-primary-rgb), 0.45);
      box-shadow: 0 4px 16px rgba(var(--k-shadow-rgb), 0.08);
    }
    .tc__ligne > td { display: block; padding: 0; min-width: 0; }
    .tc__ligne > .tc__c-utilisateur  { grid-area: utilisateur; }
    .tc__ligne > .tc__c-role         { grid-area: role; justify-self: end; }
    .tc__ligne > .tc__c-kyc          { grid-area: kyc; }
    .tc__ligne > .tc__c-verification { grid-area: verification; }
    .tc__ligne > .tc__c-trust        { grid-area: trust; }
    .tc__ligne > .tc__c-compte       { grid-area: compte; }
    .tc__ligne > td[data-label] {
      display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
      padding-top: 10px;
      border-top: 1px solid var(--k-divider);
    }
    .tc__ligne > td[data-label]::before {
      content: attr(data-label);
      flex-shrink: 0;
      padding-top: 4px;
      font-size: 12px;
      font-weight: 600;
      color: var(--k-text-2);
    }
    /* Ce qui ne concerne pas le compte (pièce, vérification, Trust Score d'un client) n'occupe pas la carte. */
    .tc__ligne > td.tc__sans-objet[data-label] { display: none; }

    .tc__utilisateur { display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
    .tc__avatar {
      width: 40px; height: 40px; flex-shrink: 0;
      border-radius: 12px;
      background: rgba(var(--k-primary-rgb), 0.12);
      color: var(--k-on-primary-tint);
      font-family: var(--fd, inherit);
      font-size: 14px;
      font-weight: 700;
    }
    .tc__ligne--desactivee .tc__avatar { filter: grayscale(1); background: var(--k-neutral-bg); color: var(--k-neutral-text); }
    .tc__identite { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
    .tc__nom {
      font-family: var(--fd, inherit);
      font-size: 15px;
      font-weight: 700;
      line-height: 1.3;
      color: var(--k-text-strong);
      overflow-wrap: anywhere;
    }
    .tc__courriel, .tc__telephone { font-size: 13px; color: var(--k-text-2); overflow-wrap: anywhere; }
    .tc__inscription { font-size: 12px; color: var(--k-text-2); }
    .tc__profil {
      flex-shrink: 0;
      margin: -6px -6px 0 0;
      --mdc-icon-button-icon-color: var(--k-on-primary-tint-2);
    }
    .tc__profil mat-icon { font-size: 20px; width: 20px; height: 20px; }

    .tc__role { padding: 3px 10px; font-size: 12px; font-weight: 700; }
    .tc__role--client      { background: var(--k-info-bg); color: var(--k-info-text); }
    .tc__role--prestataire { background: var(--k-primary-50); color: var(--k-on-primary-tint-2); }
    .tc__role--admin       { background: var(--k-vitrine-tuile-violet); color: var(--k-violet-strong); }
    .tc__role--neutre      { background: var(--k-neutral-bg); color: var(--k-neutral-text); }

    .tc__cellule { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; min-width: 0; }
    .tc__etat { gap: 4px; padding: 3px 10px; font-size: 12px; font-weight: 700; }
    .tc__etat-icone { font-size: 15px; width: 15px; height: 15px; }
    .tc__etat--succes { background: var(--k-success-bg); color: var(--k-success-text); }
    .tc__etat--neutre { background: var(--k-neutral-bg); color: var(--k-neutral-text); }
    .tc__etat--danger { background: var(--k-danger-bg); color: var(--k-danger-strong); box-shadow: inset 0 0 0 1px var(--k-danger-border); }
    .tc__protege { font-size: 12px; color: var(--k-text-2); }
    .tc__vide { color: var(--k-text-2); }

    /* Boutons d'action : libellés et fonds AA dans les deux thèmes (la primaire brute de Material ne l'est pas, #32). */
    .tc__action { --mdc-text-button-container-height: 34px; --mdc-outlined-button-container-height: 34px; --mdc-filled-button-container-height: 34px; }
    .tc__action mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .tc__action mat-spinner { display: inline-block; margin-right: 6px; vertical-align: middle; }
    .tc__action--examiner {
      --mdc-filled-button-container-color: var(--k-primary-700);
      --mdc-filled-button-label-text-color: var(--k-on-primary);
    }
    .tc__action--secondaire {
      --mdc-outlined-button-label-text-color: var(--k-on-primary-tint-2);
      --mdc-outlined-button-outline-color: rgba(var(--k-primary-rgb), 0.45);
    }
    .tc__action--danger {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }
    .tc__action--succes {
      --mdc-filled-button-container-color: var(--k-success-dk);
      --mdc-filled-button-label-text-color: var(--k-on-success);
    }

    /* ── Assez de place : un tableau à colonnes ─────────────────────────────── */
    @container comptes (min-width: 920px) {
      .tc {
        display: table;
        background: var(--k-card);
        backdrop-filter: var(--k-glass-blur);
        border: 1px solid var(--k-card-border);
        border-radius: 18px;
        border-collapse: separate;
        border-spacing: 0;
        overflow: hidden;
      }
      .tc__entete {
        display: table-header-group;
        position: static; width: auto; height: auto; margin: 0;
        overflow: visible; clip: auto; white-space: normal;
      }
      .tc tbody { display: table-row-group; }
      .tc__entete tr, .tc__ligne { display: table-row; }
      /* En-tête teinté de la couleur de marque du thème (terracotta en clair, cyan en sombre). */
      .tc__entete th {
        display: table-cell;
        padding: 12px;
        text-align: left;
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        white-space: nowrap;
        color: var(--k-on-primary-tint);
        background: rgba(var(--k-primary-rgb), 0.10);
        border-bottom: 2px solid rgba(var(--k-primary-rgb), 0.35);
      }
      .tc__ligne { padding: 0; border: 0; border-radius: 0; background: none; backdrop-filter: none; box-shadow: none; }
      .tc__ligne:hover, .tc__ligne:focus-within { box-shadow: none; }
      .tc__ligne > td,
      .tc__ligne > td[data-label],
      .tc__ligne > td.tc__sans-objet[data-label] {
        display: table-cell;
        padding: 14px 12px;
        vertical-align: middle;
        border-top: 0;
        border-bottom: 1px solid var(--k-divider);
        transition: background-color 0.15s ease;
      }
      .tc__ligne > td[data-label]::before { content: none; }
      .tc__ligne:last-child > td { border-bottom: 0; }
      .tc__ligne:hover > td, .tc__ligne:focus-within > td { background: rgba(var(--k-primary-rgb), 0.05); }
      .tc__ligne > .tc__c-utilisateur { min-width: 200px; }
      .tc__ligne > .tc__c-role { white-space: nowrap; }
      .tc__cellule { justify-content: flex-start; }
    }
  `],
})
export class TableauComptesComponent {
  @Input({ required: true }) lignes: readonly LigneCompte[] = [];
  /** Comptes dont une action attend la réponse du serveur, avec l'action. */
  @Input() actionsEnCours: ReadonlyMap<string, ActionCompte> = new Map();
  @Output() readonly activation = new EventEmitter<Compte>();
  @Output() readonly verification = new EventEmitter<Compte>();
  @Output() readonly examiner = new EventEmitter<ExamenDemande>();
  @Output() readonly profil = new EventEmitter<Compte>();
  /** Relance du calcul du Trust Score d'un prestataire (identifiant). */
  @Output() readonly relancerTrustScore = new EventEmitter<string>();

  parIdentifiant(_: number, ligne: LigneCompte): string {
    return ligne.compte.id;
  }

  role(compte: Compte): PresentationRole {
    return presentationRole(compte.role);
  }

  prestataire(compte: Compte): boolean {
    return estPrestataire(compte);
  }

  verifiable(compte: Compte): boolean {
    return peutBasculerVerification(compte);
  }

  activable(compte: Compte): boolean {
    return peutBasculerActivation(compte);
  }

  /** Dossier à examiner (pièce en attente), `null` sinon. */
  dossierExaminable(kyc: EtatChargement<DossierKyc>): DossierKyc | null {
    return kyc.statut === 'pret' && peutExaminer(kyc.donnees) ? kyc.donnees : null;
  }
}
