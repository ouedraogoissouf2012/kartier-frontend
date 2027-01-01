import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { NgFor } from '@angular/common';
import { SEGMENTS_COHORTES, SegmentCohortes } from '../../domain/models/cohortes.model';
import { formatNombre } from '../format-analytics';
import { libelleSegment } from '../libelles-cohortes';

/**
 * Filtre par type d'utilisateur : trois boutons à bascule (`aria-pressed`) dans un groupe nommé, chacun avec les inscrits
 * de la plage affichée. Aucune requête : chaque cohorte porte ses trois segments.
 */
@Component({
  selector: 'app-segment-cohortes',
  standalone: true,
  imports: [NgFor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset class="sc">
      <legend class="sc__etiquette">Type d’utilisateur</legend>
      <div class="sc__boutons">
        <button
          *ngFor="let s of segments"
          type="button"
          class="sc__bouton"
          [class.sc__bouton--actif]="s === segment"
          [attr.aria-pressed]="s === segment"
          (click)="choisir(s)"
        >{{ libelle(s) }}</button>
      </div>
    </fieldset>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .sc { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; border: 0; min-width: 0; }
    .sc__etiquette { padding: 0; font-size: 12px; font-weight: 700; color: var(--k-text-2); }
    .sc__boutons { display: flex; flex-wrap: wrap; gap: 8px; }
    .sc__bouton {
      min-height: 40px;
      padding: 6px 14px;
      border: 1px solid var(--k-card-border);
      border-radius: 20px;
      background: var(--k-card);
      color: var(--k-text-2);
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      cursor: pointer;
      transition: background-color var(--k-transition), border-color var(--k-transition);
    }
    .sc__bouton:hover { border-color: rgba(var(--k-primary-rgb), 0.45); }
    .sc__bouton:focus-visible { outline: 2px solid var(--k-text-strong); outline-offset: 2px; }
    .sc__bouton--actif, .sc__bouton--actif:hover { background: var(--k-inverse); color: var(--k-on-inverse); border-color: transparent; }
  `],
})
export class SegmentCohortesComponent {
  @Input({ required: true }) segment!: SegmentCohortes;
  /** Inscrits de la plage affichée par segment ; `null` tant qu'aucune cohorte n'est reçue (aucun nombre affiché). */
  @Input() inscrits: Readonly<Record<SegmentCohortes, number>> | null = null;
  @Output() readonly segmentChange = new EventEmitter<SegmentCohortes>();

  readonly segments = SEGMENTS_COHORTES;

  libelle(segment: SegmentCohortes): string {
    return this.inscrits === null ? libelleSegment(segment) : `${libelleSegment(segment)} (${formatNombre(this.inscrits[segment])})`;
  }

  choisir(segment: SegmentCohortes): void {
    if (segment !== this.segment) {
      this.segmentChange.emit(segment);
    }
  }
}
