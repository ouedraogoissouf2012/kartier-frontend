import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Heatmap } from '../../domain/models/heatmap.model';
import { VueHeatmap } from '../../domain/models/vue-heatmap.model';
import { formatNombre, texteCouverture, texteFenetre, texteFraicheur, titreMesure } from '../libelles-heatmap';

/**
 * Résumé de la carte affichée : ses indicateurs (pour le filtre), les demandes qu'elle ne montre pas (la carte ne se
 * lit pas comme exhaustive) et la fenêtre de calcul avec sa fraîcheur (cache d'une heure côté serveur).
 */
@Component({
  selector: 'app-resume-heatmap',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dl class="rh__indicateurs">
      <div class="rh__indicateur">
        <dt>{{ mesure }} sur la carte</dt>
        <dd>{{ nombre(vue.demandesSurCarte) }}</dd>
      </div>
      <div class="rh__indicateur">
        <dt>Quartiers avec des demandes</dt>
        <dd>{{ nombre(vue.quartiersAvecDemandes) }} <span class="rh__sur">sur {{ nombre(heatmap.quartiers.length) }}</span></dd>
      </div>
    </dl>
    <p class="rh__couverture">{{ couverture }}</p>
    <p class="rh__fenetre">{{ fenetre }}</p>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
    .rh__indicateurs { display: flex; flex-wrap: wrap; gap: 12px; margin: 0; }
    .rh__indicateur {
      flex: 1 1 200px;
      display: flex; flex-direction: column-reverse; gap: 2px;
      padding: 14px 16px;
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      border: 1px solid var(--k-card-border);
      border-radius: 16px;
    }
    .rh__indicateur dt { font-size: 13px; font-weight: 600; color: var(--k-text-2); }
    .rh__indicateur dd {
      margin: 0;
      font-size: 26px;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: var(--k-text-strong);
      font-variant-numeric: tabular-nums;
    }
    .rh__sur { font-size: 14px; font-weight: 600; letter-spacing: 0; color: var(--k-text-2); }
    .rh__couverture, .rh__fenetre { margin: 0; font-size: 13px; line-height: 1.5; color: var(--k-text-2); overflow-wrap: anywhere; }
  `],
})
export class ResumeHeatmapComponent {
  @Input({ required: true }) heatmap!: Heatmap;
  @Input({ required: true }) vue!: VueHeatmap;
  @Input() categorie: string | null = null;

  get mesure(): string {
    return titreMesure(this.categorie);
  }

  /** Demandes hors carte : comptées pour toutes les catégories (le serveur ne les répartit pas). */
  get couverture(): string {
    const texte = texteCouverture(this.heatmap.couverture);
    return this.categorie === null ? texte : `Toutes catégories : ${texte}`;
  }

  get fenetre(): string {
    return `${texteFenetre(this.heatmap)} · ${texteFraicheur(this.heatmap)}`;
  }

  nombre(valeur: number): string {
    return formatNombre(valeur);
  }
}
