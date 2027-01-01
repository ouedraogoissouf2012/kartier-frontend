import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NgFor } from '@angular/common';
import { CLASSES_RETENTION } from '../../domain/models/classe-retention.model';
import { libelleClasse } from '../libelles-cohortes';

let numero = 0;

/**
 * Légende de la matrice : les cinq classes par leurs bornes, puis les deux états sans mesure avec leur motif. Le texte
 * porte l'information ; la pastille ne fait que relier l'entrée à son aspect dans la matrice (cachée aux lecteurs
 * d'écran, qui lisent la valeur écrite dans chaque cellule).
 */
@Component({
  selector: 'app-legende-retention',
  standalone: true,
  imports: [NgFor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="lr__titre" [id]="idTitre">Part des inscrits actifs</p>
    <ul class="lr__entrees" [attr.aria-labelledby]="idTitre">
      <li *ngFor="let entree of entrees" class="lr__entree">
        <span [class]="'lr__pastille ' + entree.pastille" aria-hidden="true"></span>
        <span class="lr__libelle">{{ entree.libelle }}</span>
      </li>
    </ul>
  `,
  styles: [`
    :host { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; min-width: 0; }
    .lr__titre { margin: 0; font-size: 13px; font-weight: 700; color: var(--k-text-strong); }
    .lr__entrees { display: flex; flex-wrap: wrap; gap: 6px 14px; margin: 0; padding: 0; list-style: none; }
    .lr__entree { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: var(--k-text-2); }
    .lr__libelle { font-variant-numeric: tabular-nums; }
    .lr__pastille { width: 18px; height: 14px; flex-shrink: 0; box-sizing: border-box; border-radius: 4px; }
    .lr__pastille--n1 { background: var(--k-retention-1); }
    .lr__pastille--n2 { background: var(--k-retention-2); }
    .lr__pastille--n3 { background: var(--k-retention-3); }
    .lr__pastille--n4 { background: var(--k-retention-4); }
    .lr__pastille--n5 { background: var(--k-retention-5); }
    /* Mêmes hachures que la cellule « en cours », bordées du même trait pour rester visibles en petit. */
    .lr__pastille--en-cours {
      background-color: var(--k-retention-en-cours-fond);
      background-image: repeating-linear-gradient(135deg, var(--k-retention-en-cours-trait) 0 2px, transparent 2px 5px);
      border: 1px solid var(--k-retention-en-cours-trait);
    }
    .lr__pastille--sans-inscrit { border: 1px dashed var(--k-retention-sans-inscrit); }
  `],
})
export class LegendeRetentionComponent {
  readonly idTitre = `lr-titre-${++numero}`;
  readonly entrees: readonly { readonly pastille: string; readonly libelle: string }[] = [
    ...CLASSES_RETENTION.map((classe) => ({ pastille: `lr__pastille--n${classe.niveau}`, libelle: libelleClasse(classe) })),
    { pastille: 'lr__pastille--en-cours', libelle: 'En cours : pas encore mesurable' },
    { pastille: 'lr__pastille--sans-inscrit', libelle: 'Aucun inscrit' },
  ];
}
