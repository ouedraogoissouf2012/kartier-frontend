import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { NgIf } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Page } from '../../domain/models/annuaire.model';

/**
 * Pagination d'une liste découpée côté client : rang des éléments affichés, page courante, pages voisines. Masquée
 * quand tout tient sur une page.
 */
@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [NgIf, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav *ngIf="page.nombrePages > 1" class="pg" [attr.aria-label]="libelle">
      <p class="pg__resume">{{ page.premier }} à {{ page.dernier }} sur {{ page.total }}</p>
      <div class="pg__navigation">
        <button
          mat-icon-button
          type="button"
          class="pg__bouton"
          aria-label="Page précédente"
          [disabled]="page.numero <= 1"
          (click)="pageChange.emit(page.numero - 1)"
        >
          <mat-icon aria-hidden="true">chevron_left</mat-icon>
        </button>
        <span class="pg__position">Page {{ page.numero }} sur {{ page.nombrePages }}</span>
        <button
          mat-icon-button
          type="button"
          class="pg__bouton"
          aria-label="Page suivante"
          [disabled]="page.numero >= page.nombrePages"
          (click)="pageChange.emit(page.numero + 1)"
        >
          <mat-icon aria-hidden="true">chevron_right</mat-icon>
        </button>
      </div>
    </nav>
  `,
  styles: [`
    :host { display: block; }
    .pg { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; }
    .pg__resume { margin: 0; font-size: 13px; color: var(--k-text-2); }
    .pg__navigation { display: flex; align-items: center; gap: 4px; }
    .pg__position { font-size: 13px; font-weight: 600; color: var(--k-text-strong); white-space: nowrap; }
    .pg__bouton {
      --mdc-icon-button-icon-color: var(--k-text-strong);
      --mdc-icon-button-disabled-icon-color: var(--k-text-3);
    }
  `],
})
export class PaginationComponent {
  @Input({ required: true }) page!: Page<unknown>;
  /** Nom de la navigation pour les lecteurs d'écran. */
  @Input({ required: true }) libelle = '';
  @Output() readonly pageChange = new EventEmitter<number>();
}
