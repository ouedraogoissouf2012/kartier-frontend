import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgFor } from '@angular/common';
import { ClasseDensite, EchelleDensite } from '../../domain/models/densite.model';
import { libelleClasse } from '../libelles-heatmap';

let numero = 0;

/**
 * Légende de la carte : chaque classe de densité par ses bornes (« 1 à 25 »), avec sa pastille. Le texte porte
 * l'information, la pastille ne fait que relier la classe à sa teinte sur la carte (elle est cachée aux lecteurs
 * d'écran). La classe « aucune demande » a le contour pointillé de ses zones.
 */
@Component({
  selector: 'app-legende-densite',
  standalone: true,
  imports: [NgFor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="ld__titre" [id]="idTitre">{{ titre }}</p>
    <ul class="ld__classes" [attr.aria-labelledby]="idTitre">
      <li *ngFor="let classe of echelle.classes" class="ld__classe">
        <span [class]="'ld__pastille ld__pastille--t' + classe.teinte" aria-hidden="true"></span>
        <span class="ld__libelle">{{ libelle(classe) }}</span>
      </li>
    </ul>
  `,
  styles: [`
    :host { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; min-width: 0; }
    .ld__titre { margin: 0; font-size: 13px; font-weight: 700; color: var(--k-text-strong); }
    .ld__classes { display: flex; flex-wrap: wrap; gap: 6px 14px; margin: 0; padding: 0; list-style: none; }
    .ld__classe { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: var(--k-text-2); }
    .ld__libelle { font-variant-numeric: tabular-nums; }
    .ld__pastille {
      width: 16px; height: 16px; flex-shrink: 0;
      box-sizing: border-box;
      border-radius: 50%;
    }
    .ld__pastille--t0 { border: 2px dashed var(--k-densite-0); background: transparent; }
    .ld__pastille--t1 { background: var(--k-densite-1); }
    .ld__pastille--t2 { background: var(--k-densite-2); }
    .ld__pastille--t3 { background: var(--k-densite-3); }
    .ld__pastille--t4 { background: var(--k-densite-4); }
  `],
})
export class LegendeDensiteComponent {
  @Input({ required: true }) echelle!: EchelleDensite;
  @Input({ required: true }) titre!: string;

  readonly idTitre = `ld-titre-${++numero}`;

  libelle(classe: ClasseDensite): string {
    return libelleClasse(classe);
  }
}
