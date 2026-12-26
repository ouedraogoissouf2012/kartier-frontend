import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { NgFor } from '@angular/common';
import {
  CATEGORIES_SERVICE,
  CODES_CATEGORIE_SERVICE,
  CategorieService,
} from '../../../../shared/categories/categorie-service';

/**
 * Filtre de la recherche par catégorie : « Toutes » puis les douze catégories du backend, en boutons à bascule
 * (`aria-pressed`) dans un groupe nommé. La catégorie choisie prend sa couleur du design system (`.k-cat-*`). Une ligne
 * défilante sur téléphone, plusieurs lignes dès que la place le permet.
 */
@Component({
  selector: 'app-filtre-categories',
  standalone: true,
  imports: [NgFor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fc" role="group" aria-label="Catégorie de service">
      <button
        type="button"
        class="fc__choix"
        [class.fc__choix--actif]="selection === null"
        [attr.aria-pressed]="selection === null"
        (click)="choisir(null)"
      >Toutes</button>
      <button
        *ngFor="let c of choix"
        type="button"
        [class]="'fc__choix ' + c.classe"
        [class.fc__choix--actif]="selection === c.code"
        [attr.aria-pressed]="selection === c.code"
        (click)="choisir(c.code)"
      ><span class="fc__emoji" aria-hidden="true">{{ c.emoji }}</span>{{ c.libelle }}</button>
    </div>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .fc {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding: 2px 2px 6px;
      scrollbar-width: thin;
    }
    .fc__choix {
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 36px;
      padding: 6px 14px;
      border-radius: 20px;
      border: 1px solid var(--k-card-border);
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      color: var(--k-text-2);
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      white-space: nowrap;
      cursor: pointer;
      transition: background 0.15s, color 0.15s, border-color 0.15s;
    }
    .fc__choix:hover { border-color: var(--k-text-2); }
    .fc__choix:focus-visible { outline: 2px solid var(--k-primary-500); outline-offset: 2px; }
    .fc__emoji { font-size: 15px; line-height: 1; }
    /* Choix actif : « Toutes » aux couleurs de la marque, une catégorie aux siennes (posées par .k-cat-*). */
    .fc__choix--actif {
      background: var(--k-primary-50);
      border-color: var(--k-on-primary-tint-2);
      color: var(--k-on-primary-tint-2);
    }
    .fc__choix--actif[class*='k-cat-'] {
      background: var(--k-cat-bg);
      border-color: var(--k-cat);
      color: var(--k-cat);
    }

    @media (min-width: 768px) {
      .fc { flex-wrap: wrap; overflow-x: visible; padding-bottom: 2px; }
    }
  `],
})
export class FiltreCategoriesComponent {
  /** Catégorie choisie ; `null` : toutes. */
  @Input() selection: CategorieService | null = null;
  @Output() readonly selectionChange = new EventEmitter<CategorieService | null>();

  readonly choix = CODES_CATEGORIE_SERVICE.map((code) => ({ code, ...CATEGORIES_SERVICE[code] }));

  choisir(categorie: CategorieService | null): void {
    if (categorie !== this.selection) {
      this.selectionChange.emit(categorie);
    }
  }
}
