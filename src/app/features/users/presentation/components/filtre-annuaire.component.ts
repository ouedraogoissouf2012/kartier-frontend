import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { NgFor } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { CompteParVue, VUES_ANNUAIRE, VueAnnuaire, libelleVue } from '../../domain/models/annuaire.model';

/**
 * Filtre de l'annuaire : recherche (nom, courriel, téléphone) et vues, chacune un bouton bascule (aria-pressed) avec
 * son nombre de comptes. La vue « Pièces à examiner » est signalée tant que la file n'est pas vide.
 */
@Component({
  selector: 'app-filtre-annuaire',
  standalone: true,
  imports: [NgFor, MatFormFieldModule, MatIconModule, MatInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-form-field class="fa__recherche" appearance="outline" subscriptSizing="dynamic">
      <!-- Libellé court : un libellé flottant plus long que le champ le ferait déborder sur téléphone (mesuré à 390 px). -->
      <mat-label>Rechercher un compte</mat-label>
      <mat-icon matPrefix aria-hidden="true">search</mat-icon>
      <input matInput type="search" autocomplete="off" [value]="recherche" (input)="rechercheChange.emit(valeurDe($event))" />
      <mat-hint>Nom, courriel ou téléphone</mat-hint>
    </mat-form-field>

    <div class="fa__vues" role="group" aria-label="Afficher les comptes">
      <button
        *ngFor="let v of vues"
        type="button"
        class="k-chip fa__vue"
        [class.fa__vue--active]="v === vue"
        [class.fa__vue--signalee]="v === 'A_EXAMINER' && (compte.A_EXAMINER ?? 0) > 0"
        [attr.aria-pressed]="v === vue"
        [attr.aria-label]="compte[v] === null ? libelle(v) + ' (nombre inconnu)' : null"
        (click)="choisir(v)"
      >
        {{ libelle(v) }}
        <span class="fa__compte">{{ compte[v] ?? '?' }}</span>
      </button>
    </div>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 12px; }
    .fa__recherche {
      width: 100%;
      max-width: 520px;
      /* Champ focalisé lisible (AA) et contour visible : la couleur primaire brute de Material ne l'est pas en clair. */
      --mdc-outlined-text-field-focus-label-text-color: var(--k-on-primary-tint-2);
      --mdc-outlined-text-field-focus-outline-color: var(--k-on-primary-tint-2);
      --mdc-outlined-text-field-caret-color: var(--k-on-primary-tint-2);
    }
    .fa__vues { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 4px; scrollbar-width: none; }
    .fa__vue {
      flex-shrink: 0;
      gap: 8px;
      min-height: 40px;
      padding: 6px 14px;
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      background: var(--k-card);
      color: var(--k-text-2);
      border: 1px solid var(--k-card-border);
      transition: background-color var(--k-transition), border-color var(--k-transition);
    }
    .fa__vue:hover { border-color: rgba(var(--k-primary-rgb), 0.45); }
    .fa__vue:focus-visible { outline: 2px solid var(--k-primary-500); outline-offset: 2px; }
    .fa__vue--signalee { background: var(--k-warning-bg); color: var(--k-warning-text); border-color: transparent; }
    .fa__vue--active, .fa__vue--active:hover { background: var(--k-inverse); color: var(--k-on-inverse); border-color: transparent; }
    .fa__compte {
      min-width: 22px;
      padding: 0 6px;
      border-radius: 10px;
      font-size: 11px;
      line-height: 20px;
      text-align: center;
      background: color-mix(in srgb, currentColor 14%, transparent);
    }
  `],
})
export class FiltreAnnuaireComponent {
  @Input({ required: true }) compte!: CompteParVue;
  @Input({ required: true }) vue!: VueAnnuaire;
  @Input() recherche = '';
  @Output() readonly vueChange = new EventEmitter<VueAnnuaire>();
  @Output() readonly rechercheChange = new EventEmitter<string>();

  readonly vues = VUES_ANNUAIRE;

  libelle(vue: VueAnnuaire): string {
    return libelleVue(vue);
  }

  choisir(vue: VueAnnuaire): void {
    if (vue !== this.vue) {
      this.vueChange.emit(vue);
    }
  }

  valeurDe(evenement: Event): string {
    return (evenement.target as HTMLInputElement).value;
  }
}
