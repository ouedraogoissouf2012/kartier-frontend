import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { NoteRevue } from '../../domain/models/revue-demande.model';
import { NOTES_POSSIBLES } from '../../domain/models/saisie-revue.model';
import { noteLue, noteSur5, qualificatif } from '../libelles-revue';

let compteur = 0;

/**
 * Une note de la revue, en lecture : son titre (« Votre note », « Note de votre prestataire »), les étoiles et la note
 * écrite (« 4/5 · Bien », lue « 4 sur 5 : Bien »), puis le commentaire éventuel, sauts de ligne compris.
 */
@Component({
  selector: 'app-bloc-note',
  standalone: true,
  imports: [NgFor, NgIf, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="bn" [attr.aria-labelledby]="idTitre">
      <h4 class="bn__titre" [id]="idTitre">{{ titre }}</h4>
      <p class="bn__note">
        <span class="bn__etoiles" aria-hidden="true">
          <mat-icon *ngFor="let n of notes" class="bn__etoile" [class.bn__etoile--pleine]="n <= note.note">{{
            n <= note.note ? 'star' : 'star_border'
          }}</mat-icon>
        </span>
        <span class="bn__valeur" aria-hidden="true">{{ ecrite }}</span>
        <span class="bn__masque">{{ lue }}</span>
      </p>
      <p *ngIf="note.commentaire" class="bn__commentaire">{{ note.commentaire }}</p>
    </section>
  `,
  styles: [`
    :host { display: block; }
    .bn { display: flex; flex-direction: column; gap: 6px; padding: 12px 14px; border-radius: 12px; background: var(--k-fill); }
    .bn__titre { margin: 0; font-size: 14px; font-weight: 700; color: var(--k-text-strong); }
    .bn__note { margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; }
    .bn__etoiles { display: inline-flex; gap: 1px; }
    .bn__etoile { font-size: 20px; width: 20px; height: 20px; color: var(--k-text-2); }
    .bn__etoile--pleine { color: var(--k-star-strong); }
    .bn__valeur { font-size: 14px; font-weight: 600; color: var(--k-text-strong); }
    .bn__commentaire {
      margin: 0; font-size: 14px; line-height: 1.5; color: var(--k-text-strong);
      white-space: pre-line; overflow-wrap: anywhere;
    }
    .bn__masque {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
    }
  `],
})
export class BlocNoteComponent {
  @Input({ required: true }) titre!: string;
  @Input({ required: true }) note!: NoteRevue;

  readonly notes = NOTES_POSSIBLES;
  readonly idTitre = `bloc-note-${++compteur}`;

  get ecrite(): string {
    return `${noteSur5(this.note.note)} · ${qualificatif(this.note.note)}`;
  }

  get lue(): string {
    return `${noteLue(this.note.note)} : ${qualificatif(this.note.note)}`;
  }
}
