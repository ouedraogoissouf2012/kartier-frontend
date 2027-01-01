import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { NgFor } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ErrorStateMatcher } from '@angular/material/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { HORLOGE } from '../../../../core/temps/horloge';
import { Mois, ecrireMois, memeMois, moisDe } from '../../domain/models/mois.model';
import {
  ChampPlage,
  ErreurPlage,
  PREMIER_MOIS,
  PlageCohortes,
  nombreDeMois,
  plageDesDerniersMois,
  validerPlage,
} from '../../domain/models/plage-cohortes.model';
import { messageErreurPlage } from '../libelles-cohortes';

/** Raccourcis : les n derniers mois, mois en cours compris (24 = la plus longue plage du serveur). */
const DUREES = [6, 12, 24] as const;

/**
 * Filtre par période d'inscription : des raccourcis (6, 12, 24 derniers mois, appliqués tout de suite) et une plage
 * libre (deux champs « mois » natifs, appliqués par « Afficher » ou Entrée). La saisie est vérifiée avec les règles du
 * serveur AVANT l'envoi (message sous le champ fautif, focus sur le premier) ; le serveur reste l'autorité.
 *
 * Le mois en cours est celui de l'horloge du poste au moment de l'action (jeton `HORLOGE`) : à un changement de mois, il
 * peut différer de celui du serveur, qui refuse alors la plage (message de la page).
 */
@Component({
  selector: 'app-plage-cohortes',
  standalone: true,
  imports: [NgFor, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset class="pc">
      <legend class="pc__etiquette">Période d’inscription</legend>
      <div class="pc__raccourcis">
        <button
          *ngFor="let n of durees"
          type="button"
          class="pc__raccourci"
          [class.pc__raccourci--actif]="estAffichee(n)"
          [attr.aria-pressed]="estAffichee(n)"
          (click)="choisirDuree(n)"
        >{{ n }} derniers mois</button>
      </div>
      <form class="pc__formulaire" [formGroup]="formulaire" (ngSubmit)="afficher()" novalidate>
        <mat-form-field class="pc__champ" appearance="outline" subscriptSizing="dynamic">
          <mat-label>Premier mois</mat-label>
          <input
            #elementDepuis
            matInput
            type="month"
            name="depuis"
            formControlName="depuis"
            [min]="premierMois"
            [max]="moisMax"
            placeholder="AAAA-MM"
            [errorStateMatcher]="erreurDepuis"
          />
          <mat-error>{{ message('depuis') }}</mat-error>
        </mat-form-field>
        <mat-form-field class="pc__champ" appearance="outline" subscriptSizing="dynamic">
          <mat-label>Dernier mois</mat-label>
          <input
            #elementJusqua
            matInput
            type="month"
            name="jusqua"
            formControlName="jusqua"
            [min]="premierMois"
            [max]="moisMax"
            placeholder="AAAA-MM"
            [errorStateMatcher]="erreurJusqua"
          />
          <mat-error>{{ message('jusqua') }}</mat-error>
        </mat-form-field>
        <button mat-flat-button type="submit" class="pc__afficher">Afficher</button>
      </form>
    </fieldset>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .pc { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; border: 0; min-width: 0; }
    .pc__etiquette { padding: 0; font-size: 12px; font-weight: 700; color: var(--k-text-2); }
    .pc__raccourcis { display: flex; flex-wrap: wrap; gap: 8px; }
    .pc__raccourci {
      min-height: 40px;
      padding: 6px 14px;
      border: 1px solid var(--k-card-border);
      border-radius: 20px;
      background: var(--k-card);
      color: var(--k-text-2);
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: background-color var(--k-transition), border-color var(--k-transition);
    }
    .pc__raccourci:hover { border-color: rgba(var(--k-primary-rgb), 0.45); }
    .pc__raccourci:focus-visible { outline: 2px solid var(--k-text-strong); outline-offset: 2px; }
    .pc__raccourci--actif, .pc__raccourci--actif:hover { background: var(--k-inverse); color: var(--k-on-inverse); border-color: transparent; }

    .pc__formulaire { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 8px 12px; min-width: 0; }
    .pc__champ {
      flex: 1 1 150px;
      max-width: 200px;
      min-width: 0;
      /* Champ focalisé lisible (AA) : la couleur primaire brute de Material ne l'est pas en clair (#4). */
      --mdc-outlined-text-field-focus-label-text-color: var(--k-on-primary-tint-2);
      --mdc-outlined-text-field-focus-outline-color: var(--k-on-primary-tint-2);
      --mdc-outlined-text-field-caret-color: var(--k-on-primary-tint-2);
      /* Erreur lisible (AA) : le rouge « warn » de Material n'atteint que 4,2:1 sur blanc (#5). */
      --mdc-outlined-text-field-error-label-text-color: var(--k-danger-strong);
      --mdc-outlined-text-field-error-focus-label-text-color: var(--k-danger-strong);
      --mdc-outlined-text-field-error-outline-color: var(--k-danger-strong);
      --mdc-outlined-text-field-error-focus-outline-color: var(--k-danger-strong);
      --mdc-outlined-text-field-error-hover-outline-color: var(--k-danger-strong);
      --mat-form-field-error-text-color: var(--k-danger-strong);
    }
    .pc__afficher {
      margin-top: 6px;
      --mdc-filled-button-container-color: var(--k-inverse);
      --mdc-filled-button-label-text-color: var(--k-on-inverse);
    }
    .pc__afficher:focus-visible { outline: 2px solid var(--k-text-strong); outline-offset: 2px; }
  `],
})
export class PlageCohortesComponent implements OnChanges {
  private readonly horloge = inject(HORLOGE);

  /** Plage affichée : remplit les champs, et désigne le raccourci « pressé ». */
  @Input({ required: true }) plage!: PlageCohortes;
  @Output() readonly plageChange = new EventEmitter<PlageCohortes>();

  @ViewChild('elementDepuis', { static: true }) private readonly elementDepuis!: ElementRef<HTMLInputElement>;
  @ViewChild('elementJusqua', { static: true }) private readonly elementJusqua!: ElementRef<HTMLInputElement>;

  readonly durees = DUREES;
  readonly premierMois = ecrireMois(PREMIER_MOIS);
  readonly formulaire = new FormGroup({
    depuis: new FormControl('', { nonNullable: true }),
    jusqua: new FormControl('', { nonNullable: true }),
  });
  /** Refus de la dernière saisie envoyée ; effacés dès qu'un champ change. */
  private readonly erreurs = signal<readonly ErreurPlage[]>([]);
  readonly erreurDepuis: ErrorStateMatcher = { isErrorState: () => this.erreurDe('depuis') !== null };
  readonly erreurJusqua: ErrorStateMatcher = { isErrorState: () => this.erreurDe('jusqua') !== null };

  constructor() {
    this.formulaire.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.erreurs.set([]));
  }

  /** Dernier mois sélectionnable : le mois en cours du poste. */
  get moisMax(): string {
    return ecrireMois(this.moisCourant());
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['plage']) {
      this.formulaire.setValue({ depuis: ecrireMois(this.plage.depuis), jusqua: ecrireMois(this.plage.jusqua) }, { emitEvent: false });
      this.erreurs.set([]);
    }
  }

  /** Le raccourci de `nombre` mois correspond-il à la plage affichée (n mois jusqu'au mois en cours) ? */
  estAffichee(nombre: number): boolean {
    return memeMois(this.plage.jusqua, this.moisCourant()) && nombreDeMois(this.plage) === nombre;
  }

  choisirDuree(nombre: number): void {
    const plage = plageDesDerniersMois(nombre, this.moisCourant());
    this.formulaire.setValue({ depuis: ecrireMois(plage.depuis), jusqua: ecrireMois(plage.jusqua) });
    this.plageChange.emit(plage);
  }

  afficher(): void {
    const { depuis, jusqua } = this.formulaire.getRawValue();
    const validation = validerPlage(depuis, jusqua, this.moisCourant());
    if (validation.valide) {
      this.erreurs.set([]);
      this.plageChange.emit(validation.plage);
      return;
    }
    this.erreurs.set(validation.erreurs);
    (this.erreurDe('depuis') !== null ? this.elementDepuis : this.elementJusqua).nativeElement.focus();
  }

  message(champ: ChampPlage): string {
    const erreur = this.erreurDe(champ);
    return erreur === null ? '' : messageErreurPlage(erreur.motif, this.moisCourant());
  }

  private erreurDe(champ: ChampPlage): ErreurPlage | null {
    return this.erreurs().find((e) => e.champ === champ) ?? null;
  }

  private moisCourant(): Mois {
    return moisDe(this.horloge());
  }
}
