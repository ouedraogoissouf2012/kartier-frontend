import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { NgIf } from '@angular/common';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, ValidatorFn } from '@angular/forms';
import { ErrorStateMatcher } from '@angular/material/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {
  COMMENTAIRE_LONGUEUR_MAX,
  SaisieRevue,
  erreurCommentaire,
  erreurNote,
  longueurEnvoyee,
  validerSaisie,
} from '../../domain/models/saisie-revue.model';
import { erreurSaisie } from '../libelles-revue';
import { SelecteurNoteComponent } from './selecteur-note.component';

const regleNote: ValidatorFn = (controle: AbstractControl): ValidationErrors | null => {
  const erreur = erreurNote(controle.value as number | null);
  return erreur === null ? null : { revue: erreur };
};

const regleCommentaire: ValidatorFn = (controle: AbstractControl): ValidationErrors | null => {
  const erreur = erreurCommentaire(String(controle.value ?? ''));
  return erreur === null ? null : { revue: erreur };
};

/**
 * Note (obligatoire) et commentaire (facultatif), contrôlés avec les règles du serveur avant tout envoi : seule une
 * {@link SaisieRevue} valide est émise. Le commentaire n'est jamais tronqué en silence : au-delà de 500 caractères, le
 * champ passe en erreur (compteur toujours visible) et l'envoi est refusé jusqu'à correction ; un envoi refusé met le
 * focus sur le premier champ à corriger. Pendant l'envoi, la saisie est figée et le bouton le dit, sans perdre le focus.
 */
@Component({
  selector: 'app-formulaire-notation',
  standalone: true,
  imports: [
    NgIf, ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatProgressSpinnerModule,
    SelecteurNoteComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="fn" [formGroup]="formulaire" (ngSubmit)="soumettre()">
      <app-selecteur-note formControlName="note" [erreur]="messageNote()"></app-selecteur-note>

      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="fn__commentaire">
        <mat-label>Commentaire (facultatif)</mat-label>
        <textarea
          matInput
          rows="4"
          formControlName="commentaire"
          [readonly]="envoiEnCours"
          [errorStateMatcher]="erreurVisible"
        ></textarea>
        <mat-hint *ngIf="messageCommentaire() as message" class="fn__erreur">{{ message }}</mat-hint>
        <mat-hint align="end" class="fn__compteur" [class.fn__compteur--depasse]="commentaireTropLong()">{{ longueur() }}/{{ longueurMax }}</mat-hint>
      </mat-form-field>

      <div class="fn__pied">
        <button
          mat-flat-button
          type="submit"
          class="k-btn-primary fn__envoyer"
          [class.fn__envoyer--en-cours]="envoiEnCours"
          [attr.aria-disabled]="envoiEnCours ? 'true' : null"
        >
          <mat-spinner *ngIf="envoiEnCours" diameter="16"></mat-spinner>
          <mat-icon *ngIf="!envoiEnCours" aria-hidden="true">send</mat-icon>
          {{ envoiEnCours ? 'Envoi en cours…' : 'Envoyer ma note' }}
        </button>
      </div>
    </form>
  `,
  styles: [`
    :host { display: block; }
    .fn { display: flex; flex-direction: column; gap: 16px; }
    .fn__commentaire {
      width: 100%;
      --mdc-outlined-text-field-focus-label-text-color: var(--k-on-primary-tint-2);
      --mdc-outlined-text-field-focus-outline-color: var(--k-on-primary-tint-2);
      --mdc-outlined-text-field-caret-color: var(--k-on-primary-tint-2);
      /* En erreur, le rouge « warn » de Material n'atteint que 4,2:1 sur blanc : rouge de danger du design system (AA). */
      --mdc-outlined-text-field-error-label-text-color: var(--k-danger-strong);
      --mdc-outlined-text-field-error-focus-label-text-color: var(--k-danger-strong);
      --mdc-outlined-text-field-error-hover-label-text-color: var(--k-danger-strong);
      --mdc-outlined-text-field-error-outline-color: var(--k-danger-strong);
      --mdc-outlined-text-field-error-focus-outline-color: var(--k-danger-strong);
      --mdc-outlined-text-field-error-hover-outline-color: var(--k-danger-strong);
      --mdc-outlined-text-field-error-caret-color: var(--k-danger-strong);
      --mat-form-field-error-text-color: var(--k-danger-strong);
    }
    .fn__commentaire textarea { resize: vertical; }
    .fn__erreur, .fn__compteur--depasse { color: var(--k-danger-strong); }
    .fn__pied { display: flex; justify-content: flex-end; }
    .fn__envoyer mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .fn__envoyer mat-spinner { display: inline-block; margin-right: 6px; vertical-align: middle; }
    .fn__envoyer--en-cours { cursor: progress; }
  `],
})
export class FormulaireNotationComponent implements OnChanges {
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Une note est en route : la saisie est figée et l'envoi bloqué. */
  @Input() envoiEnCours = false;
  @Output() readonly envoyer = new EventEmitter<SaisieRevue>();

  readonly longueurMax = COMMENTAIRE_LONGUEUR_MAX;
  readonly formulaire = new FormGroup({
    note: new FormControl<number | null>(null, { validators: [regleNote] }),
    commentaire: new FormControl('', { nonNullable: true, validators: [regleCommentaire] }),
  });

  /** Une tentative d'envoi a eu lieu : les erreurs de saisie sont désormais affichées. */
  private tentative = false;

  /** Le commentaire est en erreur dès qu'il dépasse (sans attendre la sortie du champ), ou après une tentative d'envoi. */
  readonly erreurVisible: ErrorStateMatcher = {
    isErrorState: (controle) => controle !== null && controle.invalid && (controle.dirty || controle.touched || this.tentative),
  };

  ngOnChanges(changements: SimpleChanges): void {
    if ('envoiEnCours' in changements) {
      const note = this.formulaire.controls.note;
      if (this.envoiEnCours) {
        note.disable({ emitEvent: false });
      } else {
        note.enable({ emitEvent: false });
      }
    }
  }

  messageNote(): string | null {
    const erreur = erreurNote(this.formulaire.controls.note.value);
    return this.tentative && erreur !== null ? erreurSaisie(erreur) : null;
  }

  messageCommentaire(): string | null {
    const controle = this.formulaire.controls.commentaire;
    const erreur = erreurCommentaire(controle.value);
    return erreur !== null && this.erreurVisible.isErrorState(controle, null) ? erreurSaisie(erreur) : null;
  }

  commentaireTropLong(): boolean {
    return erreurCommentaire(this.formulaire.controls.commentaire.value) !== null;
  }

  longueur(): number {
    return longueurEnvoyee(this.formulaire.controls.commentaire.value);
  }

  soumettre(): void {
    if (this.envoiEnCours) {
      return;
    }
    this.tentative = true;
    const { note, commentaire } = this.formulaire.getRawValue();
    const saisie = validerSaisie(note, commentaire);
    if (saisie !== null) {
      this.envoyer.emit(saisie);
      return;
    }
    // Le focus va au premier champ à corriger, où son erreur est lue (aria-describedby).
    const cible = erreurNote(note) !== null ? 'input[type="radio"]' : 'textarea';
    this.hote.nativeElement.querySelector<HTMLElement>(cible)?.focus();
  }
}
