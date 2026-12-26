import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { messageErreurHttp } from '../../../../core/http/message-erreur';
import { AvatarComponent } from '../../../../shared/avatar/avatar.component';
import { EN_CHARGEMENT, EtatChargement, etatErreur, etatPret } from '../../../../shared/etat/etat-chargement';
import { maxLongueurNettoyee, minLongueurNettoyee, nonVide } from '../../../../shared/formulaires/validateurs';
import { AuthRepository } from '../../../auth/data/repositories/auth.repository';
import { DemandeClient } from '../../domain/models/demande-client.model';
import { CONTRAINTES_PROFIL, ProfilClient } from '../../domain/models/profil-client.model';
import { DEMANDES_CLIENT_REPOSITORY, PROFIL_CLIENT_REPOSITORY } from '../../domain/repositories/client.repositories';
import { AvisRecusComponent } from '../components/avis-recus.component';
import { HistoriqueDemandesComponent } from '../components/historique-demandes.component';

const FORMAT_NOTE = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const ETOILES = [1, 2, 3, 4, 5] as const;

/**
 * Profil du client connecté : identité (tirée du jeton, `/users/me`), avis reçus des prestataires, historique de ses
 * demandes et modification de ses informations. Chaque bloc a son propre état (chargement, échec, données) : l'échec
 * de l'historique ne masque pas le profil.
 */
@Component({
  selector: 'app-mon-profil-client',
  standalone: true,
  imports: [
    NgFor, NgIf, ReactiveFormsModule,
    MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatProgressSpinnerModule, MatSnackBarModule,
    AvatarComponent, HistoriqueDemandesComponent, AvisRecusComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pc">
      <div *ngIf="profil().statut === 'chargement'" class="pc__attente" role="status">
        <mat-spinner diameter="40"></mat-spinner>
        <span>Chargement de votre profil…</span>
      </div>

      <div *ngIf="profil().statut === 'erreur'" class="pc__erreur" role="alert">
        <mat-icon aria-hidden="true">cloud_off</mat-icon>
        <p>{{ messageErreurProfil() }}</p>
        <button mat-stroked-button type="button" class="pc__reessayer" (click)="charger()">Réessayer</button>
      </div>

      <ng-container *ngIf="donneesProfil() as p">
        <!-- ── Héros : photo, identité, avis reçus ──────────────────────────────── -->
        <section class="pc__heros" aria-labelledby="pc-nom">
          <div class="pc__identite">
            <app-avatar class="pc__avatar" [nom]="p.nom" [photoUrl]="p.photoUrl"></app-avatar>
            <div class="pc__identite-texte">
              <h1 id="pc-nom" class="pc__nom">{{ p.nom }}</h1>
              <p class="pc__email">{{ p.email }}</p>
              <p *ngIf="p.quartierNom" class="pc__quartier"><mat-icon aria-hidden="true">place</mat-icon>{{ p.quartierNom }}</p>
              <span class="k-chip pc__role">Client</span>
            </div>
          </div>

          <dl class="pc__chiffres">
            <div class="pc__chiffre-bloc">
              <dt class="pc__libelle">Note des prestataires</dt>
              <dd class="pc__valeur">
                <span class="pc__chiffre">{{ note() }}</span>
                <span class="pc__etoiles" role="img" [attr.aria-label]="libelleEtoiles()">
                  <mat-icon
                    *ngFor="let e of etoiles"
                    aria-hidden="true"
                    class="pc__etoile"
                    [class.pc__etoile--pleine]="e <= etoilesPleines()"
                  >star</mat-icon>
                </span>
              </dd>
            </div>
            <div class="pc__chiffre-bloc">
              <dt class="pc__libelle">Avis reçus</dt>
              <dd class="pc__valeur"><span class="pc__chiffre">{{ p.nbEvaluations }}</span></dd>
            </div>
          </dl>
        </section>

        <div class="pc__grille">
          <!-- ── Historique des demandes ────────────────────────────────────────── -->
          <section class="pc__section" aria-labelledby="pc-historique">
            <h2 id="pc-historique" class="pc__titre-section">Historique de vos demandes</h2>
            <p class="pc__texte-section">Vos demandes de service sur Kartier.</p>
            <div *ngIf="demandes().statut === 'chargement'" class="pc__bloc-attente" role="status">
              <mat-spinner diameter="24"></mat-spinner><span>Chargement de l’historique…</span>
            </div>
            <div *ngIf="demandes().statut === 'erreur'" class="pc__bloc-erreur" role="alert">
              <p>Historique indisponible : {{ messageErreurDemandes() }}</p>
              <button mat-stroked-button type="button" class="pc__bloc-reessayer" (click)="chargerDemandes()">Réessayer</button>
            </div>
            <app-historique-demandes *ngIf="donneesDemandes() as liste" [demandes]="liste"></app-historique-demandes>
          </section>

          <!-- ── Avis des prestataires ──────────────────────────────────────────── -->
          <section class="pc__section" aria-labelledby="pc-avis">
            <h2 id="pc-avis" class="pc__titre-section">Avis des prestataires</h2>
            <p class="pc__texte-section">Ce que les prestataires disent de vous après une prestation.</p>
            <app-avis-recus [avis]="p.avis"></app-avis-recus>
          </section>
        </div>

        <!-- ── Informations personnelles ────────────────────────────────────────── -->
        <section class="pc__section" aria-labelledby="pc-infos">
          <h2 id="pc-infos" class="pc__titre-section">Informations personnelles</h2>
          <p class="pc__texte-section">
            Votre adresse électronique ({{ p.email }}) sert à vous connecter : elle ne se modifie pas ici.
          </p>

          <form class="pc__formulaire" [formGroup]="formulaire" (ngSubmit)="enregistrer()" novalidate>
            <div class="pc__ligne">
              <mat-form-field appearance="outline">
                <mat-label>Nom complet</mat-label>
                <input matInput formControlName="nom" autocomplete="name" required [attr.maxlength]="contraintes.nomMax" />
                <mat-error *ngIf="formulaire.controls.nom.hasError('vide')">Le nom est obligatoire.</mat-error>
                <mat-error *ngIf="formulaire.controls.nom.hasError('minlength')">Au moins {{ contraintes.nomMin }} caractères.</mat-error>
                <mat-error *ngIf="formulaire.controls.nom.hasError('maxlength')">Au plus {{ contraintes.nomMax }} caractères.</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Téléphone</mat-label>
                <input matInput type="tel" formControlName="telephone" autocomplete="tel" />
                <mat-hint>Facultatif : laissez vide pour le retirer.</mat-hint>
                <mat-error>Au plus {{ contraintes.telephoneMax }} caractères.</mat-error>
              </mat-form-field>
            </div>

            <div class="pc__actions">
              <button
                mat-flat-button
                type="submit"
                class="k-btn-primary pc__enregistrer"
                [disabled]="enregistrement() || formulaire.pristine"
              >
                <mat-spinner *ngIf="enregistrement()" diameter="18"></mat-spinner>
                <mat-icon *ngIf="!enregistrement()" aria-hidden="true">save</mat-icon>
                {{ enregistrement() ? 'Enregistrement…' : 'Enregistrer les modifications' }}
              </button>
            </div>
          </form>
        </section>

        <!-- ── Session ───────────────────────────────────────────────────────────── -->
        <section class="pc__section pc__session" aria-labelledby="pc-session">
          <h2 id="pc-session" class="pc__titre-section">Session</h2>
          <button mat-stroked-button type="button" class="pc__deconnexion" (click)="seDeconnecter()">
            <mat-icon aria-hidden="true">logout</mat-icon>
            Se déconnecter
          </button>
        </section>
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
    .pc { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }

    .pc__attente {
      display: flex; flex-direction: column; align-items: center; gap: 12px;
      padding: 64px 16px; color: var(--k-text-2); font-size: 14px;
    }
    .pc__erreur {
      display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center;
      padding: 48px 16px;
      background: var(--k-danger-bg);
      border: 1px solid var(--k-danger-border);
      border-radius: 18px;
      color: var(--k-danger-strong);
    }
    .pc__erreur p { margin: 0; font-size: 14px; }
    .pc__reessayer {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }

    /* ── Héros (zone « chrome », sombre dans les deux thèmes, comme le profil prestataire) ── */
    .pc__heros {
      background: var(--k-chrome);
      backdrop-filter: var(--k-glass-blur);
      border-radius: 24px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .pc__identite { display: flex; align-items: center; gap: 16px; }
    .pc__avatar {
      width: 72px; height: 72px; flex-shrink: 0;
      border-radius: 20px;
      background: linear-gradient(135deg, var(--k-accent), var(--k-accent-dk));
      color: rgb(var(--k-on-chrome-rgb));
      font-family: var(--fd);
      font-size: 26px;
      font-weight: 700;
      box-shadow: 0 8px 20px rgba(var(--k-accent-rgb), 0.35);
    }
    .pc__identite-texte { min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
    .pc__nom {
      font-family: var(--fd); font-size: 22px; font-weight: 700; letter-spacing: -0.03em;
      color: rgb(var(--k-on-chrome-rgb)); margin: 0; overflow-wrap: anywhere;
    }
    .pc__email, .pc__quartier { margin: 0; font-size: 13px; color: rgba(var(--k-on-chrome-rgb), 0.72); overflow-wrap: anywhere; }
    .pc__quartier { display: flex; align-items: center; gap: 4px; }
    .pc__quartier mat-icon { font-size: 15px; width: 15px; height: 15px; }
    .pc__role {
      margin-top: 4px;
      padding: 3px 10px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--k-accent);
      background: rgba(var(--k-accent-rgb), 0.18);
    }

    .pc__chiffres {
      margin: 0;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      background: rgba(var(--k-on-chrome-rgb), 0.04);
      border: 1px solid rgba(var(--k-on-chrome-rgb), 0.08);
      border-radius: 16px;
      padding: 14px 4px;
    }
    .pc__chiffre-bloc { display: flex; flex-direction: column-reverse; align-items: center; gap: 4px; text-align: center; padding: 0 8px; }
    .pc__chiffre-bloc + .pc__chiffre-bloc { border-left: 1px solid rgba(var(--k-on-chrome-rgb), 0.08); }
    .pc__libelle { font-size: 11px; color: rgba(var(--k-on-chrome-rgb), 0.72); }
    .pc__valeur { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 4px; }
    .pc__chiffre {
      font-family: var(--fd); font-size: 24px; font-weight: 700; line-height: 1;
      letter-spacing: -0.03em; color: rgb(var(--k-on-chrome-rgb));
    }
    .pc__etoiles { display: flex; gap: 1px; }
    .pc__etoile { font-size: 14px; width: 14px; height: 14px; color: rgba(var(--k-on-chrome-rgb), 0.2); }
    .pc__etoile--pleine { color: var(--k-star); }

    /* ── Sections ───────────────────────────────────────────────────────────── */
    .pc__grille { display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; align-items: start; }
    .pc__section {
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      border: 1px solid var(--k-card-border);
      border-radius: 20px;
      padding: 20px;
      min-width: 0;
    }
    .pc__titre-section {
      font-family: var(--fd); font-size: 17px; font-weight: 700; letter-spacing: -0.02em;
      color: var(--k-text-strong); margin: 0 0 4px;
    }
    .pc__texte-section { font-size: 13px; color: var(--k-text-2); margin: 0 0 16px; overflow-wrap: anywhere; }
    .pc__bloc-attente, .pc__bloc-erreur {
      display: flex; align-items: center; gap: 12px; flex-wrap: wrap; font-size: 14px; color: var(--k-text-2);
    }
    .pc__bloc-erreur p { margin: 0; flex: 1 1 200px; color: var(--k-danger-strong); }
    .pc__bloc-reessayer { --mdc-outlined-button-label-text-color: var(--k-on-primary-tint-2); }

    .pc__formulaire { display: flex; flex-direction: column; gap: 8px; }
    .pc__formulaire mat-form-field {
      width: 100%;
      /* Champ focalisé lisible (AA) et contour visible (≥ 3:1) : la couleur primaire brute de Material ne l'est pas en clair. */
      --mdc-outlined-text-field-focus-label-text-color: var(--k-on-primary-tint-2);
      --mdc-outlined-text-field-focus-outline-color: var(--k-on-primary-tint-2);
      --mdc-outlined-text-field-caret-color: var(--k-on-primary-tint-2);
    }
    .pc__ligne { display: grid; grid-template-columns: 1fr; gap: 8px 12px; }
    .pc__actions { display: flex; justify-content: flex-end; margin-top: 8px; }
    .pc__enregistrer mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .pc__enregistrer mat-spinner { display: inline-block; margin-right: 8px; vertical-align: middle; }

    .pc__session { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
    .pc__session .pc__titre-section { margin: 0; }
    .pc__deconnexion {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }
    .pc__deconnexion mat-icon { font-size: 18px; width: 18px; height: 18px; }

    @media (min-width: 640px) {
      .pc__ligne { grid-template-columns: 1fr 1fr; }
      .pc__heros { padding: 28px; }
      .pc__avatar { width: 88px; height: 88px; font-size: 30px; }
      .pc__chiffre { font-size: 28px; }
    }
    @media (min-width: 768px) {
      :host { padding: 32px 40px; }
      .pc__section { padding: 28px; }
    }
    @media (min-width: 1200px) {
      .pc__grille { grid-template-columns: 3fr 2fr; }
    }
  `],
})
export class MonProfilClientComponent implements OnInit {
  private readonly profils = inject(PROFIL_CLIENT_REPOSITORY);
  private readonly demandesDepot = inject(DEMANDES_CLIENT_REPOSITORY);
  private readonly auth = inject(AuthRepository);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly contraintes = CONTRAINTES_PROFIL;
  readonly etoiles = ETOILES;

  readonly profil = signal<EtatChargement<ProfilClient>>(EN_CHARGEMENT);
  readonly demandes = signal<EtatChargement<readonly DemandeClient[]>>(EN_CHARGEMENT);
  readonly enregistrement = signal(false);

  readonly donneesProfil = computed(() => {
    const etat = this.profil();
    return etat.statut === 'pret' ? etat.donnees : null;
  });
  readonly donneesDemandes = computed(() => {
    const etat = this.demandes();
    return etat.statut === 'pret' ? etat.donnees : null;
  });
  readonly messageErreurProfil = computed(() => messageDe(this.profil()));
  readonly messageErreurDemandes = computed(() => messageDe(this.demandes()));

  readonly note = computed(() => {
    const note = this.donneesProfil()?.noteMoyenne ?? null;
    return note === null ? '—' : FORMAT_NOTE.format(note);
  });
  readonly etoilesPleines = computed(() => Math.round(this.donneesProfil()?.noteMoyenne ?? 0));
  readonly libelleEtoiles = computed(() =>
    this.donneesProfil()?.noteMoyenne == null ? 'Pas encore de note' : `Note moyenne : ${this.note()} sur 5`,
  );

  readonly formulaire = this.fb.group({
    nom: this.fb.control('', [nonVide, minLongueurNettoyee(CONTRAINTES_PROFIL.nomMin), maxLongueurNettoyee(CONTRAINTES_PROFIL.nomMax)]),
    telephone: this.fb.control('', maxLongueurNettoyee(CONTRAINTES_PROFIL.telephoneMax)),
  });

  ngOnInit(): void {
    this.charger();
  }

  /** Charge le profil et l'historique des demandes, en parallèle. */
  charger(): void {
    this.chargerProfil();
    this.chargerDemandes();
  }

  chargerDemandes(): void {
    this.demandes.set(EN_CHARGEMENT);
    this.demandesDepot
      .mesDemandes()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (demandes) => this.demandes.set(etatPret(demandes)),
        error: (erreur: unknown) => this.demandes.set(etatErreur(messageErreurHttp(erreur, 'réessayez dans un instant.'))),
      });
  }

  enregistrer(): void {
    if (this.enregistrement() || this.formulaire.pristine) {
      return;
    }
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const { nom, telephone } = this.formulaire.getRawValue();
    this.enregistrement.set(true);
    this.profils
      .mettreAJour({ nom: nom.trim(), telephone: telephone.trim() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (profil) => {
          this.enregistrement.set(false);
          this.profil.set(etatPret(profil));
          this.remplirFormulaire(profil);
          this.snackBar.open('Profil mis à jour', 'OK', { duration: 3000 });
        },
        error: (erreur: unknown) => {
          this.enregistrement.set(false);
          this.snackBar.open(messageErreurHttp(erreur, 'La mise à jour a échoué. Réessayez.'), 'OK', { duration: 4000 });
        },
      });
  }

  seDeconnecter(): void {
    this.auth.logout();
    void this.router.navigate(['/auth/login']);
  }

  private chargerProfil(): void {
    this.profil.set(EN_CHARGEMENT);
    this.profils
      .monProfil()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (profil) => {
          this.profil.set(etatPret(profil));
          this.remplirFormulaire(profil);
        },
        error: (erreur: unknown) => this.profil.set(etatErreur(messageErreurHttp(erreur, 'Impossible de charger votre profil.'))),
      });
  }

  private remplirFormulaire(profil: ProfilClient): void {
    this.formulaire.reset({ nom: profil.nom, telephone: profil.telephone ?? '' });
  }
}

function messageDe<T>(etat: EtatChargement<T>): string {
  return etat.statut === 'erreur' ? etat.message : '';
}
