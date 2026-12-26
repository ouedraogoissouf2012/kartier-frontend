import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { NgIf } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { messageErreurHttp } from '../../../../core/http/message-erreur';
import { PresentationCategorie, presentationCategorie } from '../../../../shared/categories/categorie-service';
import { maxLongueurNettoyee, nonVide } from '../../../../shared/formulaires/validateurs';
import { CONTRAINTES_DEMANDE, DemandeClient } from '../../domain/models/demande-client.model';
import { ServiceTrouve } from '../../domain/models/service-trouve.model';
import { DEMANDES_CLIENT_REPOSITORY } from '../../domain/repositories/client.repositories';

/** Ce que la boîte reçoit : le service choisi dans les résultats (prestataire et catégorie viennent du serveur). */
export interface DonneesFormulaireDemande {
  readonly service: ServiceTrouve;
}

/**
 * Formulaire d'une demande à un prestataire trouvé. La boîte envoie elle-même la demande : en cas de refus, elle reste
 * ouverte avec la saisie et le message du serveur ; en cas de succès, elle se ferme en rendant la demande enregistrée.
 * Ouverte avec l'injecteur de la page (`MatDialogConfig.injector`), elle voit les ports liés par la route client.
 */
@Component({
  selector: 'app-formulaire-demande',
  standalone: true,
  imports: [NgIf, ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatProgressSpinnerModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title class="fd__titre">Demande à {{ service.prestataireNom }}</h2>
    <mat-dialog-content class="fd__contenu">
      <p class="fd__service" [class]="'fd__service ' + categorie.classe">
        <span class="k-chip k-chip-categorie"><span aria-hidden="true">{{ categorie.emoji }}</span>{{ categorie.libelle }}</span>
        <span class="fd__service-titre">{{ service.titre }}</span>
      </p>

      <form id="formulaire-demande" class="fd__formulaire" [formGroup]="formulaire" (ngSubmit)="envoyer()" novalidate>
        <mat-form-field appearance="outline">
          <mat-label>Votre besoin</mat-label>
          <input matInput formControlName="titre" required [attr.maxlength]="contraintes.titreMax" />
          <mat-hint>Par exemple : fuite sous l’évier de la cuisine</mat-hint>
          <mat-error *ngIf="formulaire.controls.titre.hasError('vide')">Décrivez votre besoin en quelques mots.</mat-error>
          <mat-error *ngIf="formulaire.controls.titre.hasError('maxlength')">Au plus {{ contraintes.titreMax }} caractères.</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Détails (facultatif)</mat-label>
          <textarea matInput formControlName="description" rows="3" [attr.maxlength]="contraintes.descriptionMax"></textarea>
          <mat-error>Au plus {{ contraintes.descriptionMax }} caractères.</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Adresse d’intervention (facultatif)</mat-label>
          <input matInput formControlName="adresse" autocomplete="street-address" [attr.maxlength]="contraintes.adresseMax" />
          <mat-error>Au plus {{ contraintes.adresseMax }} caractères.</mat-error>
        </mat-form-field>
      </form>

      <p *ngIf="erreur() as message" class="fd__erreur" role="alert">{{ message }}</p>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="fd__actions">
      <button mat-button type="button" class="fd__annuler" [disabled]="envoi()" (click)="fermer()">Annuler</button>
      <button mat-flat-button type="submit" form="formulaire-demande" class="k-btn-primary fd__envoyer" [disabled]="envoi()">
        <mat-spinner *ngIf="envoi()" diameter="16"></mat-spinner>
        {{ envoi() ? 'Envoi…' : 'Envoyer la demande' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .fd__titre { color: var(--k-text-strong); }
    .fd__service {
      display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
      margin: 0 0 16px; font-size: 14px; font-weight: 600; color: var(--k-text-strong);
    }
    .fd__service .k-chip { gap: 4px; font-size: 11px; padding: 2px 10px; }
    .fd__service-titre { overflow-wrap: anywhere; }
    .fd__formulaire { display: flex; flex-direction: column; gap: 4px; }
    .fd__formulaire mat-form-field {
      width: 100%;
      /* Champ focalisé lisible (AA) et contour visible (≥ 3:1) : la couleur primaire brute de Material ne l'est pas en clair. */
      --mdc-outlined-text-field-focus-label-text-color: var(--k-on-primary-tint-2);
      --mdc-outlined-text-field-focus-outline-color: var(--k-on-primary-tint-2);
      --mdc-outlined-text-field-caret-color: var(--k-on-primary-tint-2);
    }
    .fd__erreur {
      margin: 8px 0 0; padding: 10px 12px; border-radius: 10px;
      font-size: 13px; color: var(--k-danger-strong); background: var(--k-danger-bg); border: 1px solid var(--k-danger-border);
    }
    .fd__actions { gap: 8px; --mat-dialog-actions-padding: 8px 24px 20px; }
    .fd__annuler { --mdc-text-button-label-text-color: var(--k-text-2); }
    .fd__envoyer mat-spinner { display: inline-block; margin-right: 8px; vertical-align: middle; }
  `],
})
export class FormulaireDemandeComponent {
  private readonly depot = inject(DEMANDES_CLIENT_REPOSITORY);
  private readonly reference = inject<MatDialogRef<FormulaireDemandeComponent, DemandeClient>>(MatDialogRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly service = inject<DonneesFormulaireDemande>(MAT_DIALOG_DATA).service;
  readonly contraintes = CONTRAINTES_DEMANDE;
  readonly envoi = signal(false);
  readonly erreur = signal<string | null>(null);

  readonly formulaire = this.fb.group({
    titre: this.fb.control('', [nonVide, maxLongueurNettoyee(CONTRAINTES_DEMANDE.titreMax)]),
    description: this.fb.control('', maxLongueurNettoyee(CONTRAINTES_DEMANDE.descriptionMax)),
    adresse: this.fb.control('', maxLongueurNettoyee(CONTRAINTES_DEMANDE.adresseMax)),
  });

  get categorie(): PresentationCategorie {
    return presentationCategorie(this.service.categorie);
  }

  envoyer(): void {
    if (this.envoi()) {
      return;
    }
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const { titre, description, adresse } = this.formulaire.getRawValue();
    this.envoi.set(true);
    this.erreur.set(null);
    // Pas de fermeture accidentelle (Échap, clic à côté) pendant l'envoi : le résultat serait perdu.
    this.reference.disableClose = true;
    this.depot
      .creer({
        prestataireId: this.service.prestataireId,
        categorie: this.service.categorie,
        titre: titre.trim(),
        description: description.trim() === '' ? null : description.trim(),
        adresse: adresse.trim() === '' ? null : adresse.trim(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (demande) => this.reference.close(demande),
        error: (erreur: unknown) => {
          this.envoi.set(false);
          this.reference.disableClose = false;
          this.erreur.set(messageErreurHttp(erreur, 'La demande n’a pas pu être envoyée. Réessayez.'));
        },
      });
  }

  fermer(): void {
    this.reference.close();
  }
}
