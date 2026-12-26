import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RetentionCohortes, inscritsParSegment } from '../../domain/models/cohortes.model';
import { texteFraicheur } from '../format-analytics';
import { texteResume } from '../libelles-cohortes';

/**
 * Résumé des cohortes affichées : les inscrits de la plage par type d'utilisateur (quel que soit le segment filtré, pour
 * situer les effectifs), puis la fraîcheur du calcul (cache d'une heure côté serveur).
 */
@Component({
  selector: 'app-resume-cohortes',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="rc__inscrits">{{ inscrits }}</p>
    <p class="rc__fraicheur">{{ fraicheur }}</p>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
    .rc__inscrits { margin: 0; font-size: 14px; font-weight: 600; line-height: 1.5; color: var(--k-text-strong); overflow-wrap: anywhere; }
    .rc__fraicheur { margin: 0; font-size: 13px; line-height: 1.5; color: var(--k-text-2); overflow-wrap: anywhere; }
  `],
})
export class ResumeCohortesComponent {
  @Input({ required: true }) retention!: RetentionCohortes;

  get inscrits(): string {
    return texteResume(inscritsParSegment(this.retention), this.retention.plage);
  }

  get fraicheur(): string {
    return texteFraicheur(this.retention.calculeLe, this.retention.valableJusqua);
  }
}
