import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { NgIf, NgSwitch, NgSwitchCase } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { dateEnLettres } from '../../../../shared/format/date-en-lettres';
import { RevueDemande } from '../../domain/models/revue-demande.model';
import { SaisieRevue } from '../../domain/models/saisie-revue.model';
import { autrePartie } from '../libelles-revue';
import { BlocNoteComponent } from './bloc-note.component';
import { FormulaireNotationComponent } from './formulaire-notation.component';

/**
 * La revue telle que le serveur la décrit au lecteur : le formulaire tant qu'une note est possible (avec l'échéance et la
 * règle du double aveugle), puis l'attente de l'autre partie, et enfin les notes une fois révélées. Rien n'y est déduit :
 * chaque état vient du serveur. Mêmes textes que le client mobile (`ContenuRevue`).
 *
 * Le titre de chaque état peut recevoir le focus (`tabindex="-1"`) : la boîte l'y place quand l'état change.
 */
@Component({
  selector: 'app-contenu-revue',
  standalone: true,
  imports: [NgIf, NgSwitch, NgSwitchCase, MatIconModule, BlocNoteComponent, FormulaireNotationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container [ngSwitch]="revue.statut">
      <div *ngSwitchCase="'A_NOTER'" class="cr">
        <h3 class="cr__titre" tabindex="-1"><mat-icon aria-hidden="true">star_outline</mat-icon><span>Notez {{ autre }}</span></h3>
        <p class="cr__ligne cr__echeance">
          <mat-icon aria-hidden="true">schedule</mat-icon><span>À donner avant le {{ finDuDelai }}.</span>
        </p>
        <p class="cr__ligne cr__aveugle">
          <mat-icon aria-hidden="true">visibility_off</mat-icon>
          <span>
            Évaluation en double aveugle : {{ autre }} ne verra votre note qu’après avoir donné la sienne, ou à
            l’échéance ; vous découvrirez la sienne au même moment. Une note envoyée ne peut plus être modifiée.
          </span>
        </p>
        <app-formulaire-notation [envoiEnCours]="envoiEnCours" (envoyer)="noter.emit($event)"></app-formulaire-notation>
      </div>

      <div *ngSwitchCase="'EN_ATTENTE'" class="cr">
        <h3 class="cr__titre" tabindex="-1"><mat-icon aria-hidden="true">hourglass_top</mat-icon><span>En attente de l’autre partie</span></h3>
        <p class="cr__texte">
          Votre note est enregistrée. Les deux notes seront révélées dès que {{ autre }} aura donné la sienne, ou au plus
          tard le {{ finDuDelai }}.
        </p>
        <app-bloc-note *ngIf="revue.noteDonnee as donnee" titre="Votre note" [note]="donnee"></app-bloc-note>
      </div>

      <div *ngSwitchCase="'REVELEE'" class="cr">
        <h3 class="cr__titre" tabindex="-1"><mat-icon aria-hidden="true">visibility</mat-icon><span>Notes révélées</span></h3>
        <app-bloc-note *ngIf="revue.noteRecue as recue" [titre]="'Note de ' + autre" [note]="recue"></app-bloc-note>
        <app-bloc-note *ngIf="revue.noteDonnee as donnee; else sansNoteDonnee" titre="Votre note" [note]="donnee"></app-bloc-note>
        <ng-template #sansNoteDonnee>
          <p class="cr__texte">Vous n’avez pas donné de note : le délai a pris fin le {{ finDuDelai }}.</p>
        </ng-template>
      </div>

      <div *ngSwitchCase="'CLOSE'" class="cr">
        <h3 class="cr__titre" tabindex="-1"><mat-icon aria-hidden="true">event_busy</mat-icon><span>Évaluation close</span></h3>
        <ng-container *ngIf="revue.noteDonnee as donnee; else sansAucuneNote">
          <p class="cr__texte">
            Le délai a pris fin le {{ finDuDelai }} sans note de {{ autre }}. Votre note lui est désormais visible.
          </p>
          <app-bloc-note titre="Votre note" [note]="donnee"></app-bloc-note>
        </ng-container>
        <ng-template #sansAucuneNote>
          <p class="cr__texte">Le délai a pris fin le {{ finDuDelai }} sans qu’aucune note ne soit donnée.</p>
        </ng-template>
      </div>

      <div *ngSwitchCase="'NON_EVALUABLE'" class="cr">
        <h3 class="cr__titre" tabindex="-1"><mat-icon aria-hidden="true">block</mat-icon><span>Évaluation indisponible</span></h3>
        <p class="cr__texte">Seule une prestation terminée, entre un client et un prestataire, peut être évaluée.</p>
      </div>
    </ng-container>
  `,
  styles: [`
    :host { display: block; }
    .cr { display: flex; flex-direction: column; gap: 16px; }
    .cr__titre {
      margin: 0; display: flex; align-items: center; gap: 8px;
      font-family: var(--fd, sans-serif); font-size: 17px; font-weight: 700; line-height: 1.3;
      color: var(--k-text-strong);
    }
    .cr__titre:focus { outline: none; }
    .cr__titre:focus-visible { outline: 2px solid var(--k-on-primary-tint-2); outline-offset: 2px; border-radius: 4px; }
    .cr__titre mat-icon { flex-shrink: 0; color: var(--k-on-primary-tint-2); }
    .cr__ligne { margin: 0; display: flex; align-items: flex-start; gap: 8px; font-size: 14px; line-height: 1.5; color: var(--k-text-strong); }
    .cr__ligne mat-icon { flex-shrink: 0; font-size: 20px; width: 20px; height: 20px; color: var(--k-text-2); }
    .cr__aveugle { padding: 12px; border-radius: 12px; background: var(--k-fill); }
    .cr__texte { margin: 0; font-size: 14px; line-height: 1.5; color: var(--k-text-strong); }
  `],
})
export class ContenuRevueComponent {
  @Input({ required: true }) revue!: RevueDemande;
  /** Une note est en route : le formulaire reste affiché, figé. */
  @Input() envoiEnCours = false;
  /** Instant présent : l'année d'une date n'est écrite que si elle diffère de la sienne. */
  @Input({ required: true }) maintenant!: Date;
  @Output() readonly noter = new EventEmitter<SaisieRevue>();

  get autre(): string {
    return autrePartie(this.revue.role);
  }

  /** Fin du délai d'évaluation, en toutes lettres ; toute revue évaluable en a une (contrat du serveur). */
  get finDuDelai(): string {
    return this.revue.echeance === null ? '' : dateEnLettres(this.revue.echeance, this.maintenant);
  }
}
