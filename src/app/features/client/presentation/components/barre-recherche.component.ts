import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { NgFor } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { EtatPosition, libellePosition } from '../../domain/models/position-recherche.model';
import { RAYONS_KM, RayonKm } from '../../domain/models/service-trouve.model';

/**
 * Barre de recherche : d'où l'on cherche (position, relocalisation), jusqu'où (rayon, envoyé au serveur), et un
 * mot-clé qui affine les résultats reçus (le backend ne cherche pas dans le texte des services : le libellé le dit).
 */
@Component({
  selector: 'app-barre-recherche',
  standalone: true,
  imports: [NgFor, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="br" aria-label="Critères de recherche">
      <div class="br__position">
        <mat-icon class="br__position-icone" aria-hidden="true">{{ icone }}</mat-icon>
        <p class="br__position-texte" aria-live="polite">{{ libelle }}</p>
        <button
          mat-stroked-button
          type="button"
          class="br__localiser"
          [disabled]="position.statut === 'localisation'"
          (click)="localiser.emit()"
        >
          <mat-icon aria-hidden="true">my_location</mat-icon>
          Me localiser
        </button>
      </div>

      <div class="br__rayon" role="group" aria-label="Rayon de recherche">
        <span class="br__rayon-libelle" aria-hidden="true">Rayon</span>
        <button
          *ngFor="let r of rayons"
          type="button"
          class="br__rayon-choix"
          [class.br__rayon-choix--actif]="r === rayon"
          [attr.aria-pressed]="r === rayon"
          [attr.aria-label]="r + ' kilomètres'"
          (click)="choisirRayon(r)"
        >{{ r }}&nbsp;km</button>
      </div>

      <mat-form-field class="br__mot-cle" appearance="outline" subscriptSizing="dynamic">
        <mat-label>Affiner par mot-clé</mat-label>
        <mat-icon matPrefix aria-hidden="true">search</mat-icon>
        <input
          matInput
          type="search"
          autocomplete="off"
          [value]="motCle"
          (input)="motCleChange.emit(valeurDe($event))"
        />
        <mat-hint>Parmi les prestataires trouvés</mat-hint>
      </mat-form-field>
    </section>
  `,
  styles: [`
    :host { display: block; }
    .br {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 14px;
      padding: 16px;
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      border: 1px solid var(--k-card-border);
      border-radius: 20px;
    }
    .br__position { display: flex; align-items: center; gap: 10px; min-width: 0; flex-wrap: wrap; }
    .br__position-icone { color: var(--k-on-primary-tint-2); flex-shrink: 0; }
    .br__position-texte {
      flex: 1 1 160px; min-width: 0; margin: 0;
      font-size: 14px; font-weight: 600; color: var(--k-text-strong);
    }
    .br__localiser {
      --mdc-outlined-button-label-text-color: var(--k-on-primary-tint-2);
      --mdc-outlined-button-outline-color: var(--k-card-border);
    }
    .br__localiser mat-icon { font-size: 18px; width: 18px; height: 18px; }

    .br__rayon { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .br__rayon-libelle { font-size: 13px; font-weight: 600; color: var(--k-text-2); margin-right: 4px; }
    .br__rayon-choix {
      min-height: 36px;
      padding: 6px 12px;
      border-radius: 10px;
      border: 1px solid var(--k-card-border);
      background: transparent;
      color: var(--k-text-2);
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .br__rayon-choix:focus-visible { outline: 2px solid var(--k-primary-500); outline-offset: 2px; }
    .br__rayon-choix--actif {
      background: var(--k-primary-50);
      border-color: var(--k-on-primary-tint-2);
      color: var(--k-on-primary-tint-2);
    }
    .br__mot-cle {
      width: 100%;
      /* Champ focalisé lisible (AA) et contour visible (≥ 3:1) : la couleur primaire brute de Material ne l'est pas en clair. */
      --mdc-outlined-text-field-focus-label-text-color: var(--k-on-primary-tint-2);
      --mdc-outlined-text-field-focus-outline-color: var(--k-on-primary-tint-2);
      --mdc-outlined-text-field-caret-color: var(--k-on-primary-tint-2);
    }

    @media (min-width: 1024px) {
      .br { grid-template-columns: minmax(0, 1.2fr) auto minmax(0, 1fr); align-items: center; gap: 20px; }
    }
  `],
})
export class BarreRechercheComponent {
  @Input({ required: true }) position!: EtatPosition;
  @Input({ required: true }) rayon!: RayonKm;
  @Input() motCle = '';
  @Output() readonly localiser = new EventEmitter<void>();
  @Output() readonly rayonChange = new EventEmitter<RayonKm>();
  @Output() readonly motCleChange = new EventEmitter<string>();

  readonly rayons = RAYONS_KM;

  get libelle(): string {
    return libellePosition(this.position);
  }

  get icone(): string {
    switch (this.position.statut) {
      case 'localisation':
        return 'location_searching';
      case 'indisponible':
        return 'location_disabled';
      case 'connue':
        return this.position.source === 'appareil' ? 'my_location' : 'location_city';
    }
  }

  choisirRayon(rayon: RayonKm): void {
    if (rayon !== this.rayon) {
      this.rayonChange.emit(rayon);
    }
  }

  valeurDe(evenement: Event): string {
    return (evenement.target as HTMLInputElement).value;
  }
}
