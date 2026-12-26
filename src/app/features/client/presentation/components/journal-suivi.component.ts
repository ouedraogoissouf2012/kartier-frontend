import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { DatePipe, NgFor } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { EvenementSuivi } from '../../domain/models/journal-suivi.model';

/** Historique daté d'une demande, du plus ancien au plus récent : uniquement des dates conservées par le backend. */
@Component({
  selector: 'app-journal-suivi',
  standalone: true,
  imports: [NgFor, DatePipe, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol class="js">
      <li *ngFor="let e of evenements" class="js__evenement">
        <span class="js__icone" aria-hidden="true"><mat-icon>{{ e.icone }}</mat-icon></span>
        <span class="js__libelle">{{ e.libelle }}</span>
        <time class="js__date" [attr.datetime]="e.date">{{ e.date | date: "dd/MM/yyyy 'à' HH:mm" }}</time>
      </li>
    </ol>
  `,
  styles: [`
    :host { display: block; }
    .js { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
    .js__evenement {
      position: relative;
      display: grid;
      grid-template-columns: 28px minmax(0, 1fr);
      grid-template-areas: "icone libelle" "icone date";
      column-gap: 10px;
      padding-bottom: 12px;
    }
    /* Trait vertical qui relie les évènements. */
    .js__evenement:not(:last-child)::before {
      content: '';
      position: absolute;
      left: 13px;
      top: 28px;
      bottom: 0;
      width: 2px;
      background: var(--k-divider);
    }
    .js__icone {
      grid-area: icone;
      width: 28px; height: 28px;
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      background: var(--k-fill);
      color: var(--k-text-2);
    }
    .js__icone mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .js__libelle { grid-area: libelle; font-size: 13px; font-weight: 600; color: var(--k-text-strong); overflow-wrap: anywhere; }
    .js__date { grid-area: date; font-size: 12px; color: var(--k-text-2); }
  `],
})
export class JournalSuiviComponent {
  @Input({ required: true }) evenements: readonly EvenementSuivi[] = [];
}
