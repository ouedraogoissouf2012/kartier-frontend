import { ChangeDetectionStrategy, Component, ElementRef, Input, ViewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { PresentationCategorie, presentationCategorie } from '../../../../shared/categories/categorie-service';
import { PeriodeHeatmap, ReglesSatisfaction } from '../../domain/models/heatmap.model';
import { LigneQuartier } from '../../domain/models/vue-heatmap.model';
import {
  PresentationSatisfaction,
  formatNombre,
  libellePeriode,
  presentationSatisfaction,
  texteRegleSatisfaction,
  titreMesure,
} from '../libelles-heatmap';

/**
 * Tableau des quartiers : l'alternative textuelle complète de la carte (mêmes nombres, même ordre), lisible au clavier
 * et par les lecteurs d'écran. Mobile d'abord : une carte par quartier ; dès que la place le permet (requête de
 * conteneur ≥ 640 px), un tableau à colonnes. Les rôles ARIA explicites gardent la sémantique de tableau quand
 * l'affichage en cartes change le `display`.
 */
@Component({
  selector: 'app-tableau-quartiers',
  standalone: true,
  imports: [NgFor, NgIf],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <table class="tq" role="table">
      <caption #elementLegende class="tq__legende" tabindex="-1">
        Quartiers, du plus au moins demandé ({{ periodeLue }})
      </caption>
      <thead class="tq__entete" role="rowgroup">
        <tr role="row">
          <th scope="col" role="columnheader">Quartier</th>
          <th scope="col" role="columnheader">{{ mesure }}</th>
          <th scope="col" role="columnheader">Catégorie dominante</th>
          <th scope="col" role="columnheader">Satisfaction des clients</th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        <tr *ngFor="let ligne of lignes; trackBy: parIdentifiant" role="row" class="tq__ligne">
          <th scope="row" role="rowheader" class="tq__c-quartier">
            <span class="tq__nom">{{ ligne.quartier.nom }}</span>
            <span *ngIf="ligne.quartier.ville.trim() !== ''" class="tq__ville">{{ ligne.quartier.ville }}</span>
          </th>
          <td role="cell" class="tq__c-demandes" [attr.data-label]="mesure">
            <span class="tq__mesure">
              <span [class]="'tq__pastille tq__pastille--t' + ligne.classe.teinte" aria-hidden="true"></span>
              <span class="tq__nombre">{{ nombre(ligne.demandes) }}</span>
              <span *ngIf="categorie !== null" class="tq__total">sur {{ nombre(ligne.quartier.demandes) }}</span>
            </span>
          </td>
          <td role="cell" class="tq__c-dominante" data-label="Catégorie dominante">
            <span
              *ngIf="ligne.quartier.categorieDominante as code; else aucune"
              [class]="'k-chip k-chip-categorie tq__categorie ' + categorieDe(code).classe"
            ><span aria-hidden="true">{{ categorieDe(code).emoji }}</span><span class="tq__libelle-categorie">{{ categorieDe(code).libelle }}</span></span>
            <ng-template #aucune><span class="tq__aucune">Aucune demande</span></ng-template>
          </td>
          <td role="cell" class="tq__c-satisfaction" data-label="Satisfaction">
            <span class="tq__satisfaction" *ngIf="satisfaction(ligne) as s">
              <span class="tq__valeur" [class.tq__valeur--non-calculee]="!s.calculee">{{ s.valeur }}</span>
              <span class="tq__detail">{{ s.detail }}</span>
            </span>
          </td>
        </tr>
      </tbody>
    </table>
    <p class="tq__note">{{ regleSatisfaction }}</p>
  `,
  styles: [`
    :host { display: block; container: quartiers / inline-size; min-width: 0; }

    .tq__entete {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
    }

    /* ── Mobile d'abord : une carte par quartier ──────────────────────────── */
    .tq { display: block; width: 100%; border-collapse: collapse; }
    .tq__legende {
      display: block;
      margin-bottom: 12px;
      text-align: left;
      font-size: 14px;
      font-weight: 700;
      color: var(--k-text-strong);
      border-radius: 6px;
    }
    .tq__legende:focus-visible, .tq__legende:focus { outline: 3px solid var(--k-text-strong); outline-offset: 4px; }
    .tq tbody { display: flex; flex-direction: column; gap: 10px; }
    .tq__ligne {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas:
        "quartier     demandes"
        "dominante    dominante"
        "satisfaction satisfaction";
      gap: 8px 12px;
      padding: 14px 16px;
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      border: 1px solid var(--k-card-border);
      border-radius: 16px;
    }
    .tq__ligne > th, .tq__ligne > td { display: block; padding: 0; min-width: 0; text-align: left; font-weight: inherit; }
    .tq__ligne > .tq__c-quartier     { grid-area: quartier; }
    .tq__ligne > .tq__c-demandes     { grid-area: demandes; justify-self: end; }
    .tq__ligne > .tq__c-dominante    { grid-area: dominante; }
    .tq__ligne > .tq__c-satisfaction { grid-area: satisfaction; }
    .tq__ligne > td.tq__c-dominante[data-label], .tq__ligne > td.tq__c-satisfaction[data-label] {
      display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
      padding-top: 8px;
      border-top: 1px solid var(--k-divider);
    }
    .tq__ligne > td.tq__c-dominante[data-label]::before, .tq__ligne > td.tq__c-satisfaction[data-label]::before {
      content: attr(data-label);
      flex-shrink: 0;
      font-size: 12px;
      font-weight: 600;
      color: var(--k-text-2);
    }

    .tq__nom {
      display: block;
      font-size: 15px;
      font-weight: 700;
      line-height: 1.3;
      color: var(--k-text-strong);
      overflow-wrap: anywhere;
    }
    .tq__ville { display: block; font-size: 12px; color: var(--k-text-2); overflow-wrap: anywhere; }

    .tq__mesure { display: inline-flex; align-items: baseline; gap: 6px; white-space: nowrap; }
    .tq__pastille {
      align-self: center;
      width: 12px; height: 12px; flex-shrink: 0;
      box-sizing: border-box;
      border-radius: 50%;
    }
    .tq__pastille--t0 { border: 2px dashed var(--k-densite-0); }
    .tq__pastille--t1 { background: var(--k-densite-1); }
    .tq__pastille--t2 { background: var(--k-densite-2); }
    .tq__pastille--t3 { background: var(--k-densite-3); }
    .tq__pastille--t4 { background: var(--k-densite-4); }
    .tq__nombre {
      font-size: 18px;
      font-weight: 800;
      color: var(--k-text-strong);
      font-variant-numeric: tabular-nums;
    }
    .tq__total { font-size: 12px; color: var(--k-text-2); }

    .tq__categorie { gap: 4px; padding: 3px 10px; font-size: 12px; font-weight: 700; }
    .tq__aucune { font-size: 13px; color: var(--k-text-2); }

    .tq__satisfaction { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; text-align: right; min-width: 0; }
    .tq__valeur { font-size: 14px; font-weight: 700; color: var(--k-text-strong); font-variant-numeric: tabular-nums; }
    .tq__valeur--non-calculee { font-weight: 600; color: var(--k-text-2); }
    .tq__detail { font-size: 12px; color: var(--k-text-2); overflow-wrap: anywhere; }

    .tq__note { margin: 12px 0 0; font-size: 12px; line-height: 1.5; color: var(--k-text-2); }

    /* ── Assez de place : un tableau à colonnes ─────────────────────────────── */
    @container quartiers (min-width: 640px) {
      .tq { display: table; table-layout: fixed; }
      .tq__legende { display: table-caption; }
      .tq__entete {
        position: static; width: auto; height: auto; margin: 0;
        overflow: visible; clip: auto; white-space: normal;
        display: table-header-group;
      }
      .tq__entete th {
        padding: 10px 14px;
        text-align: left;
        font-size: 12px;
        font-weight: 700;
        color: var(--k-on-primary-tint);
        background: rgba(var(--k-primary-rgb), 0.08);
      }
      .tq__entete th:first-child { border-radius: 12px 0 0 12px; width: 32%; }
      .tq__entete th:last-child { border-radius: 0 12px 12px 0; }
      .tq tbody { display: table-row-group; }
      .tq__ligne {
        display: table-row;
        padding: 0;
        background: none;
        backdrop-filter: none;
        border: 0;
        border-radius: 0;
      }
      .tq__ligne > th, .tq__ligne > td,
      .tq__ligne > td.tq__c-dominante[data-label], .tq__ligne > td.tq__c-satisfaction[data-label] {
        display: table-cell;
        vertical-align: middle;
        padding: 12px 14px;
        border-top: 0;
        border-bottom: 1px solid var(--k-divider);
      }
      .tq__ligne > td.tq__c-dominante[data-label]::before, .tq__ligne > td.tq__c-satisfaction[data-label]::before {
        content: none;
      }
      .tq__ligne:hover > th, .tq__ligne:hover > td { background: rgba(var(--k-primary-rgb), 0.04); }
      .tq__satisfaction { align-items: flex-start; text-align: left; }
    }
  `],
})
export class TableauQuartiersComponent {
  @Input({ required: true }) lignes: readonly LigneQuartier[] = [];
  /** Catégorie filtrée ; `null` : toutes. */
  @Input() categorie: string | null = null;
  @Input({ required: true }) regles!: ReglesSatisfaction;
  /** Période des lignes (celle de la heatmap affichée). */
  @Input({ required: true }) periode!: PeriodeHeatmap;

  @ViewChild('elementLegende', { static: true }) private readonly elementLegende!: ElementRef<HTMLElement>;

  get mesure(): string {
    return titreMesure(this.categorie);
  }

  get periodeLue(): string {
    return libellePeriode(this.periode);
  }

  /** Règle du taux de satisfaction, d'après les règles envoyées par le serveur. */
  get regleSatisfaction(): string {
    return texteRegleSatisfaction(this.regles);
  }

  /** Amène le focus sur le tableau (lien d'évitement de la carte). */
  focaliser(): void {
    this.elementLegende.nativeElement.focus();
  }

  nombre(valeur: number): string {
    return formatNombre(valeur);
  }

  categorieDe(code: string): PresentationCategorie {
    return presentationCategorie(code);
  }

  satisfaction(ligne: LigneQuartier): PresentationSatisfaction {
    return presentationSatisfaction(ligne.quartier.satisfaction, this.regles);
  }

  parIdentifiant(_indice: number, ligne: LigneQuartier): string {
    return ligne.quartier.id;
  }
}
