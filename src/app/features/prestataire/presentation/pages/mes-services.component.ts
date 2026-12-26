import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { messageErreurHttp } from '../../../../core/http/message-erreur';
import {
  CATEGORIES_SERVICE,
  CODES_CATEGORIE_SERVICE,
  CategorieService,
} from '../../../../shared/categories/categorie-service';
import { EN_CHARGEMENT, EtatChargement, etatErreur, etatPret } from '../../../../shared/etat/etat-chargement';
import { maxLongueurNettoyee, minLongueurNettoyee, nonVide } from '../../../../shared/formulaires/validateurs';
import { CONTRAINTES, ServicePrestataire } from '../../domain/models/profil-prestataire.model';
import { SERVICES_PRESTATAIRE_REPOSITORY } from '../../domain/repositories/prestataire.repositories';
import { CarteServiceComponent } from '../components/carte-service.component';

const AUCUN_SERVICE: readonly ServicePrestataire[] = [];

/** Services publiés par le prestataire : grille aux couleurs des catégories, et publication d'un nouveau service. */
@Component({
  selector: 'app-mes-services',
  standalone: true,
  imports: [
    NgIf, NgFor, ReactiveFormsModule,
    MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, MatSelectModule,
    MatProgressSpinnerModule, MatSnackBarModule,
    CarteServiceComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ms">
      <header class="ms__entete">
        <div>
          <h1 class="ms__titre">Mes services</h1>
          <p class="ms__sous-titre">{{ decompte() }}</p>
        </div>
        <button
          mat-flat-button
          type="button"
          class="k-btn-primary ms__ajouter"
          [attr.aria-expanded]="formulaireOuvert()"
          aria-controls="ms-formulaire"
          (click)="basculerFormulaire()"
        >
          <mat-icon aria-hidden="true">{{ formulaireOuvert() ? 'close' : 'add' }}</mat-icon>
          {{ formulaireOuvert() ? 'Annuler' : 'Ajouter un service' }}
        </button>
      </header>

      <section *ngIf="formulaireOuvert()" id="ms-formulaire" class="ms__carte-formulaire k-animate" aria-labelledby="ms-nouveau">
        <h2 id="ms-nouveau" class="ms__formulaire-titre">Nouveau service</h2>
        <p class="ms__formulaire-texte">Décrivez le service que vous proposez aux clients du quartier.</p>

        <form class="ms__formulaire" [formGroup]="formulaire" (ngSubmit)="publier()" novalidate>
          <div class="ms__ligne">
            <mat-form-field appearance="outline">
              <mat-label>Catégorie</mat-label>
              <mat-select formControlName="categorie" required>
                <mat-option *ngFor="let c of categories" [value]="c.code">{{ c.emoji }} {{ c.libelle }}</mat-option>
              </mat-select>
              <mat-error>Choisissez une catégorie.</mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Tarif horaire (F CFA)</mat-label>
              <input matInput type="number" min="1" inputmode="numeric" formControlName="tarif" />
              <mat-hint>Laissez vide pour un prix à discuter.</mat-hint>
              <mat-error>Le tarif doit être supérieur à zéro.</mat-error>
            </mat-form-field>
          </div>

          <mat-form-field appearance="outline">
            <mat-label>Titre du service</mat-label>
            <input matInput formControlName="titre" required [attr.maxlength]="contraintes.titreMax" />
            <mat-error *ngIf="formulaire.controls.titre.hasError('vide')">Le titre est obligatoire.</mat-error>
            <mat-error *ngIf="formulaire.controls.titre.hasError('minlength')">
              Au moins {{ contraintes.titreMin }} caractères.
            </mat-error>
            <mat-error *ngIf="formulaire.controls.titre.hasError('maxlength')">
              Au plus {{ contraintes.titreMax }} caractères.
            </mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Description (facultative)</mat-label>
            <textarea matInput formControlName="description" rows="3"></textarea>
            <mat-hint align="end">{{ formulaire.controls.description.value.length }} / {{ contraintes.descriptionMax }}</mat-hint>
            <mat-error>Au plus {{ contraintes.descriptionMax }} caractères.</mat-error>
          </mat-form-field>

          <div class="ms__actions">
            <button mat-flat-button type="submit" class="k-btn-primary ms__publier" [disabled]="publication()">
              <mat-spinner *ngIf="publication(); else iconePublier" diameter="18"></mat-spinner>
              <ng-template #iconePublier><mat-icon aria-hidden="true">publish</mat-icon></ng-template>
              {{ publication() ? 'Publication…' : 'Publier le service' }}
            </button>
          </div>
        </form>
      </section>

      <div *ngIf="etat().statut === 'chargement'" class="ms__attente" role="status">
        <mat-spinner diameter="40"></mat-spinner>
        <span>Chargement de vos services…</span>
      </div>

      <div *ngIf="etat().statut === 'erreur'" class="ms__erreur" role="alert">
        <mat-icon aria-hidden="true">cloud_off</mat-icon>
        <p>{{ messageErreur() }}</p>
        <button mat-stroked-button type="button" class="ms__reessayer" (click)="charger()">Réessayer</button>
      </div>

      <ng-container *ngIf="etat().statut === 'pret'">
        <div *ngIf="services().length === 0; else grille" class="ms__vide">
          <div class="ms__vide-icone" aria-hidden="true">🔧</div>
          <p class="ms__vide-titre">Aucun service publié</p>
          <p class="ms__vide-texte">Ajoutez votre premier service pour être visible des clients.</p>
        </div>
        <ng-template #grille>
          <ul class="ms__grille">
            <li *ngFor="let s of services(); trackBy: parIdentifiant"><app-carte-service [service]="s"></app-carte-service></li>
          </ul>
        </ng-template>
      </ng-container>
    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');

    :host {
      --fd: 'Space Grotesk', sans-serif;
      --fb: 'Plus Jakarta Sans', sans-serif;
      display: block;
      padding: 20px 16px;
      font-family: var(--fb);
    }
    .ms { max-width: 1200px; margin: 0 auto; }

    .ms__entete {
      display: flex; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; gap: 16px;
      margin-bottom: 24px;
    }
    .ms__titre {
      font-family: var(--fd); font-size: 22px; font-weight: 700; letter-spacing: -0.03em;
      color: var(--k-text-strong); margin: 0 0 4px;
    }
    .ms__sous-titre { font-size: 14px; color: var(--k-text-2); margin: 0; }
    .ms__ajouter mat-icon, .ms__publier mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .ms__publier mat-spinner { display: inline-block; margin-right: 8px; vertical-align: middle; }

    .ms__carte-formulaire {
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      border: 1px solid var(--k-card-border);
      border-radius: 20px;
      padding: 20px;
      margin-bottom: 24px;
    }
    .ms__formulaire-titre {
      font-family: var(--fd); font-size: 17px; font-weight: 700; color: var(--k-text-strong); margin: 0 0 4px;
    }
    .ms__formulaire-texte { font-size: 13px; color: var(--k-text-2); margin: 0 0 20px; }
    .ms__formulaire { display: flex; flex-direction: column; gap: 8px; }
    .ms__formulaire mat-form-field { width: 100%; }
    .ms__ligne { display: grid; grid-template-columns: 1fr; gap: 8px 12px; }
    .ms__actions { display: flex; justify-content: flex-end; margin-top: 8px; }

    .ms__attente {
      display: flex; flex-direction: column; align-items: center; gap: 12px;
      padding: 64px 16px; color: var(--k-text-2); font-size: 14px;
    }
    .ms__erreur {
      display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center;
      padding: 48px 16px;
      background: var(--k-danger-bg);
      border: 1px solid var(--k-danger-border);
      border-radius: 18px;
      color: var(--k-danger-strong);
    }
    .ms__erreur p { margin: 0; font-size: 14px; }
    .ms__reessayer {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }

    .ms__vide { display: flex; flex-direction: column; align-items: center; padding: 64px 16px; text-align: center; }
    .ms__vide-icone { font-size: 52px; margin-bottom: 16px; }
    .ms__vide-titre {
      font-family: var(--fd); font-size: 18px; font-weight: 700; color: var(--k-text-strong); margin: 0 0 8px;
    }
    .ms__vide-texte { font-size: 14px; color: var(--k-text-2); margin: 0; }

    .ms__grille {
      list-style: none; margin: 0; padding: 0;
      display: grid; grid-template-columns: 1fr; gap: 16px;
    }

    @media (min-width: 640px) {
      .ms__ligne { grid-template-columns: 1fr 1fr; }
      .ms__grille { grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); }
    }
    @media (min-width: 768px) {
      :host { padding: 32px 40px; }
      .ms__titre { font-size: 24px; }
      .ms__carte-formulaire { padding: 28px; }
    }
  `],
})
export class MesServicesComponent implements OnInit {
  private readonly depot = inject(SERVICES_PRESTATAIRE_REPOSITORY);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly contraintes = CONTRAINTES;
  readonly categories = CODES_CATEGORIE_SERVICE.map((code) => ({ code, ...CATEGORIES_SERVICE[code] }));

  readonly etat = signal<EtatChargement<readonly ServicePrestataire[]>>(EN_CHARGEMENT);
  readonly formulaireOuvert = signal(false);
  readonly publication = signal(false);

  readonly services = computed(() => {
    const etat = this.etat();
    return etat.statut === 'pret' ? etat.donnees : AUCUN_SERVICE;
  });
  readonly decompte = computed(() => {
    const n = this.services().length;
    if (n === 0) {
      return 'Aucun service publié';
    }
    return n === 1 ? '1 service publié' : `${n} services publiés`;
  });
  readonly messageErreur = computed(() => {
    const etat = this.etat();
    return etat.statut === 'erreur' ? etat.message : '';
  });

  readonly formulaire = this.fb.group({
    categorie: this.fb.control<CategorieService | ''>('', Validators.required),
    titre: this.fb.control('', [
      nonVide,
      minLongueurNettoyee(CONTRAINTES.titreMin),
      maxLongueurNettoyee(CONTRAINTES.titreMax),
    ]),
    description: this.fb.control('', maxLongueurNettoyee(CONTRAINTES.descriptionMax)),
    /** Facultatif (prix à discuter) ; s'il est donné, strictement positif. */
    tarif: this.fb.control<number | null>(null, Validators.min(1)),
  });

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.etat.set(EN_CHARGEMENT);
    this.depot
      .mesServices()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (services) => this.etat.set(etatPret(services)),
        error: (erreur: unknown) =>
          this.etat.set(etatErreur(messageErreurHttp(erreur, 'Impossible de charger vos services.'))),
      });
  }

  basculerFormulaire(): void {
    this.formulaireOuvert.update((ouvert) => !ouvert);
  }

  publier(): void {
    if (this.publication()) {
      return;
    }
    const { categorie, titre, description, tarif } = this.formulaire.getRawValue();
    if (this.formulaire.invalid || categorie === '') {
      this.formulaire.markAllAsTouched();
      return;
    }
    this.publication.set(true);
    const descriptionNettoyee = description.trim();
    this.depot
      .publier({ categorie, titre: titre.trim(), description: descriptionNettoyee === '' ? null : descriptionNettoyee, tarif })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.publication.set(false);
          this.formulaireOuvert.set(false);
          this.formulaire.reset();
          this.snackBar.open('Service publié', 'OK', { duration: 3000 });
          this.charger();
        },
        error: (erreur: unknown) => {
          this.publication.set(false);
          this.snackBar.open(messageErreurHttp(erreur, 'La publication a échoué. Réessayez.'), 'OK', { duration: 4000 });
        },
      });
  }

  parIdentifiant(_: number, service: ServicePrestataire): string {
    return service.id;
  }
}
