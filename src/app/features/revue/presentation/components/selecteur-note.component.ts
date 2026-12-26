import { ChangeDetectionStrategy, Component, Input, computed, forwardRef, signal } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { NOTES_POSSIBLES } from '../../domain/models/saisie-revue.model';
import { libelleEtoile, noteSur5, qualificatif } from '../libelles-revue';

let compteur = 0;

/**
 * Saisie d'une note de 1 à 5 étoiles, utilisable sans la vue et sans la souris (champ de formulaire réactif) :
 * - chaque étoile est un VRAI bouton radio du groupe « Votre note », nommé « 4 étoiles sur 5 : Bien » : flèches du
 *   clavier, lecteurs d'écran et formulaires le comprennent sans rien réinventer ; le bouton, invisible, couvre l'étoile ;
 * - chaque étoile offre une cible de 44 × 44 px ;
 * - la note choisie est aussi ÉCRITE (« 4/5 · Bien ») : rien ne repose sur la couleur seule, et une étoile retenue est
 *   pleine, les autres évidées (forme et couleur, 3:1 au moins sur la surface, WCAG 1.4.11).
 * Mêmes règles que le sélecteur du client mobile (`SelecteurNote`).
 */
@Component({
  selector: 'app-selecteur-note',
  standalone: true,
  imports: [NgFor, NgIf, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SelecteurNoteComponent), multi: true }],
  template: `
    <fieldset class="sn">
      <legend class="sn__legende">Votre note</legend>
      <div class="sn__etoiles">
        <label *ngFor="let n of notes" class="sn__etoile" [class.sn__etoile--pleine]="estPleine(n)">
          <input
            type="radio"
            class="sn__radio"
            [name]="nom"
            [value]="n"
            [checked]="valeur() === n"
            [disabled]="desactive()"
            [attr.aria-invalid]="erreur ? 'true' : null"
            [attr.aria-describedby]="erreur ? idErreur : null"
            (change)="choisir(n)"
            (blur)="toucher()"
          />
          <mat-icon class="sn__icone" aria-hidden="true">{{ estPleine(n) ? 'star' : 'star_border' }}</mat-icon>
          <span class="sn__masque">{{ libelle(n) }}</span>
        </label>
      </div>
      <p class="sn__valeur">{{ texteValeur() }}</p>
      <p *ngIf="erreur" class="sn__erreur" [id]="idErreur">{{ erreur }}</p>
    </fieldset>
  `,
  styles: [`
    :host { display: block; }
    .sn { margin: 0; padding: 0; border: 0; min-width: 0; }
    .sn__legende { padding: 0; margin: 0 0 4px; font-size: 14px; font-weight: 600; color: var(--k-text-strong); }
    .sn__etoiles { display: flex; flex-wrap: wrap; gap: 4px; }
    .sn__etoile {
      position: relative;
      display: inline-flex; align-items: center; justify-content: center;
      width: 44px; height: 44px;
      border-radius: 12px;
      cursor: pointer;
    }
    .sn__etoile:hover { background: var(--k-fill); }
    /* Le bouton radio couvre toute l'étoile : il reçoit le clic et le focus, l'icône n'est que son dessin. */
    .sn__radio { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: inherit; }
    .sn__radio:disabled { cursor: default; }
    .sn__icone { font-size: 32px; width: 32px; height: 32px; color: var(--k-text-2); pointer-events: none; }
    .sn__etoile--pleine .sn__icone { color: var(--k-star-strong); }
    /* Anneau de focus du clavier : la teinte foncée de la marque atteint 3:1 dans les deux thèmes (la primaire claire non). */
    .sn__radio:focus-visible + .sn__icone { outline: 2px solid var(--k-on-primary-tint-2); outline-offset: 4px; border-radius: 6px; }
    .sn__valeur { margin: 4px 0 0; font-size: 14px; color: var(--k-text-strong); }
    .sn__erreur { margin: 4px 0 0; font-size: 13px; line-height: 1.4; color: var(--k-danger-strong); }
    .sn__masque {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
    }
  `],
})
export class SelecteurNoteComponent implements ControlValueAccessor {
  /** Erreur de saisie à afficher sous les étoiles, et à relier à chacune ; `null` si aucune. */
  @Input() erreur: string | null = null;

  readonly notes = NOTES_POSSIBLES;
  /** Nom du groupe de boutons radio, propre à ce sélecteur. */
  readonly nom = `note-revue-${++compteur}`;
  readonly idErreur = `${this.nom}-erreur`;

  readonly valeur = signal<number | null>(null);
  readonly desactive = signal(false);
  readonly texteValeur = computed(() => {
    const valeur = this.valeur();
    return valeur === null ? 'Aucune note choisie' : `${noteSur5(valeur)} · ${qualificatif(valeur)}`;
  });

  private surChangement: (note: number | null) => void = () => undefined;
  private surToucher: () => void = () => undefined;

  readonly libelle = libelleEtoile;

  estPleine(note: number): boolean {
    const valeur = this.valeur();
    return valeur !== null && note <= valeur;
  }

  choisir(note: number): void {
    this.valeur.set(note);
    this.surChangement(note);
  }

  toucher(): void {
    this.surToucher();
  }

  writeValue(valeur: unknown): void {
    this.valeur.set(typeof valeur === 'number' ? valeur : null);
  }

  registerOnChange(fonction: (note: number | null) => void): void {
    this.surChangement = fonction;
  }

  registerOnTouched(fonction: () => void): void {
    this.surToucher = fonction;
  }

  setDisabledState(desactive: boolean): void {
    this.desactive.set(desactive);
  }
}
