import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { NgFor } from '@angular/common';
import { CompteParFiltre, FILTRES_STATUT, FiltreStatut, libelleFiltre } from '../../domain/models/demande-recue.model';

/**
 * Filtre des demandes reçues par statut : un bouton bascule par statut (aria-pressed), avec son nombre de demandes.
 * Le filtre actif prend la puce du design system de son statut (`.k-chip-<statut>`).
 */
@Component({
  selector: 'app-filtre-statut',
  standalone: true,
  imports: [NgFor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fs" role="group" aria-label="Filtrer les demandes par statut">
      <button
        *ngFor="let filtre of filtres"
        type="button"
        [class]="classes(filtre)"
        [attr.aria-pressed]="filtre === selection"
        (click)="choisir(filtre)"
      >
        {{ libelle(filtre) }}
        <span class="fs__compte">{{ compte[filtre] }}</span>
      </button>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .fs { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 4px; scrollbar-width: thin; }
    .fs__filtre {
      gap: 8px;
      min-height: 40px;
      padding: 6px 14px;
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      transition: background-color var(--k-transition), border-color var(--k-transition);
    }
    .fs__filtre:focus-visible { outline: 2px solid var(--k-primary-500); outline-offset: 2px; }
    /* Inactif : neutre. Actif : la puce .k-chip-<statut> du design system fixe fond et texte. */
    .fs__filtre--inactif { background: var(--k-card); color: var(--k-text-2); border-color: var(--k-card-border); }
    .fs__filtre--inactif:hover { border-color: rgba(var(--k-primary-rgb), 0.45); }
    .fs__filtre--toutes { background: var(--k-inverse); color: var(--k-on-inverse); }
    .fs__compte {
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
export class FiltreStatutComponent {
  @Input({ required: true }) compte!: CompteParFiltre;
  @Input({ required: true }) selection!: FiltreStatut;
  @Output() readonly selectionChange = new EventEmitter<FiltreStatut>();

  readonly filtres = FILTRES_STATUT;

  libelle(filtre: FiltreStatut): string {
    return libelleFiltre(filtre);
  }

  classes(filtre: FiltreStatut): string {
    const base = 'k-chip fs__filtre';
    if (filtre !== this.selection) {
      return `${base} fs__filtre--inactif`;
    }
    return filtre === 'TOUTES'
      ? `${base} fs__filtre--actif fs__filtre--toutes`
      : `${base} fs__filtre--actif k-chip-${filtre.toLowerCase()}`;
  }

  choisir(filtre: FiltreStatut): void {
    if (filtre !== this.selection) {
      this.selectionChange.emit(filtre);
    }
  }
}
