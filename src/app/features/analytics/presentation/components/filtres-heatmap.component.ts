import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { NgFor } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { PERIODES_HEATMAP, PeriodeHeatmap } from '../../domain/models/heatmap.model';
import { ChoixCategorie } from '../../domain/models/vue-heatmap.model';
import { formatNombre, libelleCategorie, libelleCourtPeriode } from '../libelles-heatmap';

/** Valeur de « Toutes les catégories » : aucun code de catégorie n'est vide. */
const TOUTES = '';

/**
 * Filtres de la carte, sur une ligne au-dessus de tout ce qu'ils filtrent : la période d'abord (trois boutons à bascule
 * dans un groupe nommé, `aria-pressed`), puis la catégorie (liste avec, pour chacune, ses demandes sur la carte).
 */
@Component({
  selector: 'app-filtres-heatmap',
  standalone: true,
  imports: [NgFor, MatFormFieldModule, MatSelectModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset class="fh__periode">
      <legend class="fh__etiquette">Période</legend>
      <div class="fh__boutons">
        <button
          *ngFor="let p of periodes"
          type="button"
          class="fh__bouton"
          [class.fh__bouton--actif]="p === periode"
          [attr.aria-pressed]="p === periode"
          (click)="choisirPeriode(p)"
        >{{ libellePeriode(p) }}</button>
      </div>
    </fieldset>

    <mat-form-field class="fh__categorie" appearance="outline" subscriptSizing="dynamic">
      <!-- Libellé court : un libellé flottant plus long que le champ le ferait déborder sur téléphone (#5). -->
      <mat-label>Catégorie</mat-label>
      <mat-select
        [value]="categorie ?? toutes"
        [disabled]="choix.length === 0"
        panelClass="k-liste-lisible"
        (selectionChange)="choisirCategorie($event.value)"
      >
        <!-- Sans heatmap reçue, aucun nombre : « (0) » ferait croire à une période sans demande. -->
        <mat-option [value]="toutes">Toutes les catégories{{ choix.length === 0 ? '' : ' (' + nombre(total) + ')' }}</mat-option>
        <mat-option *ngFor="let c of choix; trackBy: parCode" [value]="c.code">
          {{ libelleCategorie(c.code) }} ({{ nombre(c.demandes) }})
        </mat-option>
      </mat-select>
      <mat-hint>Entre parenthèses : demandes sur la carte</mat-hint>
    </mat-form-field>
  `,
  styles: [`
    :host { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 12px 24px; min-width: 0; }
    .fh__periode { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; border: 0; min-width: 0; }
    .fh__etiquette { padding: 0; font-size: 12px; font-weight: 700; color: var(--k-text-2); }
    .fh__boutons { display: flex; flex-wrap: wrap; gap: 8px; }
    .fh__bouton {
      min-height: 40px;
      padding: 6px 14px;
      border: 1px solid var(--k-card-border);
      border-radius: 20px;
      background: var(--k-card);
      color: var(--k-text-2);
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: background-color var(--k-transition), border-color var(--k-transition);
    }
    .fh__bouton:hover { border-color: rgba(var(--k-primary-rgb), 0.45); }
    .fh__bouton:focus-visible { outline: 2px solid var(--k-text-strong); outline-offset: 2px; }
    .fh__bouton--actif, .fh__bouton--actif:hover { background: var(--k-inverse); color: var(--k-on-inverse); border-color: transparent; }
    .fh__categorie {
      width: 100%;
      max-width: 320px;
      /* Champ focalisé lisible (AA) : la couleur primaire brute de Material ne l'est pas en clair (#4). */
      --mdc-outlined-text-field-focus-label-text-color: var(--k-on-primary-tint-2);
      --mdc-outlined-text-field-focus-outline-color: var(--k-on-primary-tint-2);
      --mat-select-focused-arrow-color: var(--k-on-primary-tint-2);
    }
  `],
})
export class FiltresHeatmapComponent {
  @Input({ required: true }) periode!: PeriodeHeatmap;
  @Input() categorie: string | null = null;
  @Input({ required: true }) choix: readonly ChoixCategorie[] = [];
  @Output() readonly periodeChange = new EventEmitter<PeriodeHeatmap>();
  @Output() readonly categorieChange = new EventEmitter<string | null>();

  readonly periodes = PERIODES_HEATMAP;
  /**
   * Valeur de l'option « Toutes » dans la liste : une option de valeur `null` est, pour `mat-select`, une option de
   * réinitialisation qui laisse le champ vide ; « Toutes » doit au contraire s'afficher comme choix courant.
   */
  readonly toutes = TOUTES;

  /** Demandes sur la carte, toutes catégories. */
  get total(): number {
    return this.choix.reduce((somme, c) => somme + c.demandes, 0);
  }

  choisirCategorie(valeur: string): void {
    this.categorieChange.emit(valeur === TOUTES ? null : valeur);
  }

  choisirPeriode(periode: PeriodeHeatmap): void {
    if (periode !== this.periode) {
      this.periodeChange.emit(periode);
    }
  }

  libellePeriode(periode: PeriodeHeatmap): string {
    return libelleCourtPeriode(periode);
  }

  libelleCategorie(code: string): string {
    return libelleCategorie(code);
  }

  nombre(valeur: number): string {
    return formatNombre(valeur);
  }

  parCode(_indice: number, choix: ChoixCategorie): string {
    return choix.code;
  }
}
