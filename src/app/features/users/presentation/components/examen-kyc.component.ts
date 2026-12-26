import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { filter, switchMap } from 'rxjs';
import { messageErreurHttp } from '../../../../core/http/message-erreur';
import { Confirmation } from '../../../../shared/confirmation/confirmation';
import { EN_CHARGEMENT, EtatChargement, etatErreur, etatPret } from '../../../../shared/etat/etat-chargement';
import { Compte } from '../../domain/models/compte.model';
import {
  AffichagePiece,
  DecisionKyc,
  DossierKyc,
  ErreurMotif,
  MOTIF_REFUS_LONGUEUR_MAX,
  affichagePiece,
  erreurMotifRefus,
  libelleTypeDocument,
  messageErreurMotif,
  refus,
  typeMimeNormalise,
  validation,
} from '../../domain/models/dossier-kyc.model';
import { KYC_ADMIN_REPOSITORY } from '../../domain/repositories/utilisateurs.repositories';
import { confirmationDecision } from '../actions-comptes';

/** Ce que la page reçoit de la boîte d'examen. */
export interface DonneesExamen {
  readonly compte: Compte;
  readonly dossier: DossierKyc;
}

/** Décision enregistrée, ou dossier qui n'est plus en attente (décidé ailleurs entre-temps : 409). */
export type ResultatExamen =
  | { readonly statut: 'decide'; readonly dossier: DossierKyc }
  | { readonly statut: 'perime'; readonly message: string };

/**
 * Pièce reçue : montrable (image ou PDF) avec son adresse locale (`blob:`, révoquée à la fermeture), ou non montrable
 * — aucune adresse n'est alors créée.
 */
type PieceAffichee =
  | { readonly affichage: Exclude<AffichagePiece, 'non-pris-en-charge'>; readonly url: string }
  | { readonly affichage: 'non-pris-en-charge' };

/**
 * Examen d'une pièce d'identité en attente. La pièce est lue en flux binaire à l'ouverture (chaque lecture est
 * journalisée par le serveur), montrée sans jamais être exécutée (image dans la page, PDF dans la visionneuse du
 * navigateur, autre format non affiché) puis oubliée à la fermeture. Une décision n'est possible qu'une fois la pièce
 * affichée, et toujours après confirmation ; un refus exige un motif, transmis au prestataire.
 */
@Component({
  selector: 'app-examen-kyc',
  standalone: true,
  imports: [
    NgIf, DatePipe, ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatIconModule,
    MatInputModule, MatProgressSpinnerModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title class="ek__titre">Pièce d’identité de {{ donnees.compte.nom }}</h2>
    <mat-dialog-content class="ek__contenu">
      <p class="ek__meta">
        {{ typeDocument }}
        <ng-container *ngIf="donnees.dossier.soumisLe as soumisLe">
          · soumise le <time [attr.datetime]="soumisLe">{{ soumisLe | date: "dd/MM/yyyy 'à' HH:mm" }}</time>
        </ng-container>
        · {{ donnees.compte.email }}
      </p>

      <div class="ek__piece">
        <div *ngIf="piece().statut === 'chargement'" class="ek__attente" role="status">
          <mat-spinner diameter="32"></mat-spinner>
          <span>Chargement de la pièce…</span>
        </div>

        <div *ngIf="piece().statut === 'erreur'" class="ek__erreur-piece" role="alert">
          <mat-icon aria-hidden="true">broken_image</mat-icon>
          <p>{{ messagePiece() }}</p>
          <button mat-stroked-button type="button" class="ek__reessayer" (click)="chargerPiece()">Réessayer</button>
        </div>

        <ng-container *ngIf="pieceAffichee() as p">
          <ng-container *ngIf="p.affichage === 'image'">
            <img class="ek__image" [src]="p.url" [alt]="'Pièce d’identité de ' + donnees.compte.nom" />
            <a class="ek__ouvrir" [href]="p.url" target="_blank" rel="noopener">Ouvrir en grand</a>
          </ng-container>
          <div *ngIf="p.affichage === 'pdf'" class="ek__pdf">
            <mat-icon aria-hidden="true">picture_as_pdf</mat-icon>
            <p>Document PDF : il s’ouvre dans un nouvel onglet, dans la visionneuse du navigateur.</p>
            <a mat-stroked-button class="ek__ouvrir-pdf" [href]="p.url" target="_blank" rel="noopener">Ouvrir la pièce</a>
          </div>
          <p *ngIf="p.affichage === 'non-pris-en-charge'" class="ek__non-pris" role="alert">
            Ce format ne peut pas être affiché sans risque : la pièce n’est pas montrée.
          </p>
        </ng-container>
      </div>

      <p class="ek__rappel">Vérifiez que le nom de la pièce correspond au compte : <strong>{{ donnees.compte.nom }}</strong>.</p>

      <mat-form-field *ngIf="mode() === 'refus'" class="ek__motif" appearance="outline">
        <mat-label>Motif du refus (transmis au prestataire)</mat-label>
        <textarea #champMotif matInput rows="3" [formControl]="motif"></textarea>
        <mat-hint align="end">{{ longueurMotif() }} / {{ longueurMax }}</mat-hint>
        <mat-error *ngIf="erreurMotif() as erreur">{{ messageMotif(erreur) }}</mat-error>
      </mat-form-field>

      <p *ngIf="erreurEnvoi()" class="ek__erreur" role="alert">{{ erreurEnvoi() }}</p>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="ek__actions">
      <ng-container *ngIf="mode() === 'choix'">
        <button mat-button type="button" class="ek__fermer" [mat-dialog-close]="undefined" [disabled]="envoi()" cdkFocusInitial>Fermer</button>
        <button
          mat-stroked-button
          type="button"
          class="ek__refuser"
          [disabled]="!decisionPossible() || envoi()"
          (click)="mode.set('refus')"
        >
          Refuser la pièce
        </button>
        <button
          mat-flat-button
          type="button"
          class="ek__valider"
          [disabled]="!validationPossible() || envoi()"
          (click)="decider(valider())"
        >
          <mat-spinner *ngIf="envoi()" diameter="16"></mat-spinner>
          Valider la pièce
        </button>
      </ng-container>
      <ng-container *ngIf="mode() === 'refus'">
        <button mat-button type="button" class="ek__retour" [disabled]="envoi()" (click)="mode.set('choix')">Retour</button>
        <button mat-stroked-button type="button" class="ek__confirmer-refus" [disabled]="envoi()" (click)="refuser()">
          <mat-spinner *ngIf="envoi()" diameter="16"></mat-spinner>
          Refuser la pièce
        </button>
      </ng-container>
    </mat-dialog-actions>
  `,
  styles: [`
    .ek__titre { color: var(--k-text-strong); }
    .ek__contenu { display: flex; flex-direction: column; gap: 12px; }
    .ek__meta { margin: 0; font-size: 13px; color: var(--k-text-2); overflow-wrap: anywhere; }
    .ek__piece {
      display: flex; flex-direction: column; align-items: center; gap: 8px;
      min-height: 160px;
      padding: 12px;
      border-radius: 14px;
      background: var(--k-fill);
      border: 1px solid var(--k-card-border);
    }
    .ek__attente, .ek__erreur-piece, .ek__pdf {
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
      flex: 1; padding: 16px; text-align: center; font-size: 14px; color: var(--k-text-2);
    }
    .ek__erreur-piece { color: var(--k-danger-strong); }
    .ek__erreur-piece p, .ek__pdf p { margin: 0; }
    .ek__pdf mat-icon, .ek__erreur-piece mat-icon { font-size: 36px; width: 36px; height: 36px; }
    .ek__image { display: block; max-width: 100%; max-height: 50vh; object-fit: contain; border-radius: 8px; }
    .ek__ouvrir { font-size: 13px; font-weight: 600; color: var(--k-on-primary-tint-2); }
    .ek__non-pris { margin: auto 0; font-size: 14px; color: var(--k-danger-strong); text-align: center; }
    .ek__rappel { margin: 0; font-size: 13px; color: var(--k-text-2); }
    .ek__rappel strong { color: var(--k-text-strong); }
    .ek__motif {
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
    .ek__erreur { margin: 0; font-size: 14px; color: var(--k-danger-strong); }
    .ek__actions { gap: 8px; flex-wrap: wrap; --mat-dialog-actions-padding: 8px 24px 20px; }
    .ek__actions mat-spinner { display: inline-block; margin-right: 6px; vertical-align: middle; }
    /* Libellés de boutons Material lisibles (AA) dans les deux thèmes (#32). */
    .ek__fermer, .ek__retour { --mdc-text-button-label-text-color: var(--k-text-2); }
    .ek__refuser, .ek__confirmer-refus {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }
    .ek__valider {
      --mdc-filled-button-container-color: var(--k-success-dk);
      --mdc-filled-button-label-text-color: var(--k-on-success);
    }
    .ek__reessayer, .ek__ouvrir-pdf {
      --mdc-outlined-button-label-text-color: var(--k-on-primary-tint-2);
      --mdc-outlined-button-outline-color: rgba(var(--k-primary-rgb), 0.45);
    }
  `],
})
export class ExamenKycComponent implements OnInit, OnDestroy {
  readonly donnees = inject<DonneesExamen>(MAT_DIALOG_DATA);
  private readonly depot = inject(KYC_ADMIN_REPOSITORY);
  private readonly confirmation = inject(Confirmation);
  private readonly dialogRef = inject<MatDialogRef<ExamenKycComponent, ResultatExamen>>(MatDialogRef);
  private readonly destroyRef = inject(DestroyRef);

  readonly longueurMax = MOTIF_REFUS_LONGUEUR_MAX;
  readonly typeDocument = libelleTypeDocument(this.donnees.dossier.typeDocument);
  readonly piece = signal<EtatChargement<PieceAffichee>>(EN_CHARGEMENT);
  readonly mode = signal<'choix' | 'refus'>('choix');
  readonly envoi = signal(false);
  readonly erreurEnvoi = signal<string | null>(null);
  readonly motif = new FormControl('', {
    nonNullable: true,
    validators: (champ) => {
      const erreur = erreurMotifRefus(champ.value as string);
      return erreur === null ? null : { motif: erreur };
    },
  });
  private readonly valeurMotif = signal('');

  readonly pieceAffichee = computed(() => {
    const piece = this.piece();
    return piece.statut === 'pret' ? piece.donnees : null;
  });
  readonly messagePiece = computed(() => {
    const piece = this.piece();
    return piece.statut === 'erreur' ? piece.message : '';
  });
  /** Une décision suppose d'avoir la pièce sous les yeux. */
  readonly decisionPossible = computed(() => this.pieceAffichee() !== null);
  /** Une pièce non affichable peut être refusée, jamais validée. */
  readonly validationPossible = computed(() => {
    const piece = this.pieceAffichee();
    return piece !== null && piece.affichage !== 'non-pris-en-charge';
  });
  readonly longueurMotif = computed(() => this.valeurMotif().trim().length);

  @ViewChild('champMotif')
  set champMotif(champ: ElementRef<HTMLTextAreaElement> | undefined) {
    champ?.nativeElement.focus();
  }

  constructor() {
    this.motif.valueChanges.pipe(takeUntilDestroyed()).subscribe((valeur) => this.valeurMotif.set(valeur));
  }

  ngOnInit(): void {
    this.chargerPiece();
  }

  ngOnDestroy(): void {
    this.liberer();
  }

  chargerPiece(): void {
    this.liberer();
    this.piece.set(EN_CHARGEMENT);
    this.depot
      .piece(this.donnees.dossier.prestataireId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ contenu, typeMime }) => {
          const affichage = affichagePiece(typeMime);
          if (affichage === 'non-pris-en-charge') {
            this.piece.set(etatPret({ affichage }));
            return;
          }
          // Le type du Blob est fixé à celui reconnu : le navigateur ne devine rien (jamais d'interprétation en HTML).
          const url = URL.createObjectURL(new Blob([contenu], { type: typeMimeNormalise(typeMime) }));
          this.piece.set(etatPret({ affichage, url }));
        },
        error: (erreur: unknown) =>
          this.piece.set(etatErreur(messageErreurHttp(erreur, 'La pièce n’a pas pu être chargée. Réessayez.'))),
      });
  }

  erreurMotif(): ErreurMotif | null {
    return (this.motif.errors?.['motif'] as ErreurMotif | undefined) ?? null;
  }

  messageMotif(erreur: ErreurMotif): string {
    return messageErreurMotif(erreur);
  }

  valider(): DecisionKyc {
    return validation();
  }

  refuser(): void {
    this.motif.markAsTouched();
    if (this.motif.invalid) {
      return;
    }
    this.decider(refus(this.motif.value));
  }

  decider(decision: DecisionKyc): void {
    if (this.envoi()) {
      return;
    }
    this.confirmation
      .demander(confirmationDecision(this.donnees.compte, decision))
      .pipe(
        filter((confirme) => confirme),
        switchMap(() => {
          this.commencerEnvoi();
          return this.depot.decider(this.donnees.dossier.prestataireId, decision);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (dossier) => {
          this.finirEnvoi();
          this.dialogRef.close({ statut: 'decide', dossier });
        },
        error: (erreur: unknown) => {
          this.finirEnvoi();
          const message = messageErreurHttp(erreur, 'La décision n’a pas été enregistrée. Réessayez.');
          if (erreur instanceof HttpErrorResponse && erreur.status === 409) {
            this.dialogRef.close({ statut: 'perime', message });
            return;
          }
          this.erreurEnvoi.set(message);
        },
      });
  }

  private commencerEnvoi(): void {
    this.erreurEnvoi.set(null);
    this.envoi.set(true);
    this.dialogRef.disableClose = true;
  }

  private finirEnvoi(): void {
    this.envoi.set(false);
    this.dialogRef.disableClose = false;
  }

  /** Oublie l'adresse locale de la pièce : son contenu n'est plus joignable dans la page. */
  private liberer(): void {
    const piece = this.pieceAffichee();
    if (piece !== null && piece.affichage !== 'non-pris-en-charge') {
      URL.revokeObjectURL(piece.url);
    }
  }
}
