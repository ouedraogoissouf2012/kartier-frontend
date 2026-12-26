import { ChangeDetectionStrategy, Component, Injectable, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { Observable, map } from 'rxjs';

/** Action principale (engagement) ou destructive (annulation, refus). */
export type TonConfirmation = 'principal' | 'danger';

/** Ce que l'utilisateur doit confirmer avant une action définitive. */
export interface DemandeConfirmation {
  readonly titre: string;
  readonly message: string;
  /** Conséquences à lire avant de confirmer (une par ligne). */
  readonly consequences?: readonly string[];
  /** Libellé du bouton de confirmation : un verbe d'action, jamais « OK ». */
  readonly confirmer: string;
  readonly ton: TonConfirmation;
}

/**
 * Boîte de confirmation. « Annuler » reçoit le focus à l'ouverture : une validation par la touche Entrée ne déclenche
 * jamais l'action définitive par mégarde.
 */
@Component({
  selector: 'app-dialogue-confirmation',
  standalone: true,
  imports: [NgFor, NgIf, MatDialogModule, MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title class="dc__titre">{{ demande.titre }}</h2>
    <mat-dialog-content class="dc__contenu">
      <p class="dc__message">{{ demande.message }}</p>
      <ul *ngIf="demande.consequences?.length" class="dc__consequences">
        <li *ngFor="let consequence of demande.consequences">{{ consequence }}</li>
      </ul>
    </mat-dialog-content>
    <mat-dialog-actions align="end" class="dc__actions">
      <button mat-button type="button" class="dc__annuler" [mat-dialog-close]="false" cdkFocusInitial>Annuler</button>
      <button
        *ngIf="demande.ton === 'principal'"
        mat-flat-button
        type="button"
        class="k-btn-primary dc__confirmer"
        [mat-dialog-close]="true"
      >{{ demande.confirmer }}</button>
      <button
        *ngIf="demande.ton === 'danger'"
        mat-stroked-button
        type="button"
        class="dc__confirmer dc__confirmer--danger"
        [mat-dialog-close]="true"
      >{{ demande.confirmer }}</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dc__titre { color: var(--k-text-strong); }
    .dc__message { margin: 0; font-size: 14px; line-height: 1.6; color: var(--k-text-strong); }
    .dc__consequences { margin: 12px 0 0; padding-left: 20px; font-size: 13px; line-height: 1.6; color: var(--k-text-2); }
    .dc__actions { gap: 8px; flex-wrap: wrap; --mat-dialog-actions-padding: 8px 24px 20px; }
    /* Libellés de boutons Material lisibles (AA) dans les deux thèmes : la couleur primaire brute ne l'est pas (#32). */
    .dc__annuler { --mdc-text-button-label-text-color: var(--k-text-2); }
    .dc__confirmer--danger {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }
  `],
})
export class DialogueConfirmationComponent {
  readonly demande = inject<DemandeConfirmation>(MAT_DIALOG_DATA);
}

/** Demande une confirmation à l'utilisateur : `true` s'il confirme, `false` s'il annule ou ferme la boîte. */
@Injectable({ providedIn: 'root' })
export class Confirmation {
  private readonly dialog = inject(MatDialog);

  demander(demande: DemandeConfirmation): Observable<boolean> {
    return this.dialog
      .open<DialogueConfirmationComponent, DemandeConfirmation, boolean>(DialogueConfirmationComponent, {
        data: demande,
        width: '460px',
        maxWidth: 'calc(100vw - 32px)',
        autoFocus: 'first-tabbable',
        restoreFocus: true,
      })
      .afterClosed()
      .pipe(map((reponse) => reponse === true));
  }
}
