import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { EtapeSuivi } from '../../domain/models/demande-client.model';

/**
 * Frise du parcours d'une demande : étapes franchies (cochées), étape courante (`aria-current="step"`), étapes à
 * venir. Seules les dates conservées par le backend sont affichées ; une étape franchie sans date n'en invente pas.
 */
@Component({
  selector: 'app-frise-statut',
  standalone: true,
  imports: [NgFor, NgIf, DatePipe, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol class="fs" aria-label="Étapes de la demande">
      <li
        *ngFor="let e of etapes"
        class="fs__etape"
        [class.fs__etape--atteinte]="e.atteinte"
        [class.fs__etape--courante]="e.courante"
        [class.fs__etape--annulee]="e.code === 'ANNULEE'"
        [attr.aria-current]="e.courante ? 'step' : null"
      >
        <span class="fs__marque" aria-hidden="true">
          <mat-icon *ngIf="e.atteinte">{{ e.code === 'ANNULEE' ? 'close' : 'check' }}</mat-icon>
        </span>
        <span class="fs__texte">
          <span class="fs__libelle">{{ e.libelle }}<span *ngIf="!e.atteinte" class="fs__masque"> (à venir)</span></span>
          <time *ngIf="e.date" class="fs__date" [attr.datetime]="e.date">{{ e.date | date: 'dd/MM/yyyy' }}</time>
        </span>
      </li>
    </ol>
  `,
  styles: [`
    :host { display: block; }
    .fs { list-style: none; margin: 0; padding: 0; display: flex; }
    .fs__etape {
      position: relative;
      flex: 1 1 0;
      min-width: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      text-align: center;
      color: var(--k-text-2);
    }
    /* Trait qui relie une étape à la précédente : plein si l'étape est franchie. */
    .fs__etape + .fs__etape::before {
      content: '';
      position: absolute;
      top: 11px;
      right: calc(50% + 15px);
      left: calc(-50% + 15px);
      height: 2px;
      border-radius: 1px;
      background: var(--k-card-border);
    }
    .fs__etape--atteinte + .fs__etape--atteinte::before { background: var(--k-success); }
    /* Plus spécifique que la règle précédente (l'encapsulation ajoute un attribut à chaque sélecteur composé). */
    .fs__etape--atteinte + .fs__etape--atteinte.fs__etape--annulee::before { background: var(--k-neutral); }

    .fs__marque {
      width: 24px; height: 24px;
      flex-shrink: 0;
      box-sizing: border-box;
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      border: 2px solid var(--k-card-border);
      background: var(--k-card);
    }
    .fs__marque mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .fs__etape--atteinte .fs__marque { border-color: var(--k-success); background: var(--k-success-bg); color: var(--k-success-text); }
    .fs__etape--annulee .fs__marque { border-color: var(--k-neutral); background: var(--k-neutral-bg); color: var(--k-neutral-text); }
    .fs__etape--courante .fs__marque { box-shadow: 0 0 0 4px rgba(var(--k-success-rgb), 0.18); }
    .fs__etape--courante.fs__etape--annulee .fs__marque { box-shadow: none; }

    .fs__texte { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .fs__libelle { font-size: 12px; font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
    .fs__etape--atteinte .fs__libelle { color: var(--k-text-strong); }
    .fs__etape--courante .fs__libelle { font-weight: 700; }
    .fs__date { font-size: 11px; color: var(--k-text-2); }
    .fs__masque {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
    }
  `],
})
export class FriseStatutComponent {
  @Input({ required: true }) etapes: readonly EtapeSuivi[] = [];
}
