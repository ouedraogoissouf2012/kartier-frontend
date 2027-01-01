import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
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
import {
  maxLongueurNettoyee,
  minLongueurNettoyee,
  nonVide,
  urlHttps,
} from '../../../../shared/formulaires/validateurs';
import { CONTRAINTES, ProfilPrestataire, StatistiquesPrestataire } from '../../domain/models/profil-prestataire.model';
import { TrustScoreComponent } from '../../../../shared/trust-score/trust-score.component';
import { TrustScore } from '../../../../shared/trust-score/trust-score.model';
import { DossierKyc } from '../../domain/models/verification.model';
import {
  CONFIANCE_PRESTATAIRE_REPOSITORY,
  PROFIL_PRESTATAIRE_REPOSITORY,
  VERIFICATION_IDENTITE_REPOSITORY,
} from '../../domain/repositories/prestataire.repositories';
import { BadgeVerificationComponent } from '../components/badge-verification.component';
import { TuileVerificationComponent } from '../components/tuile-verification.component';

const FORMAT_NOTE = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const ETOILES = [1, 2, 3, 4, 5] as const;

/**
 * Profil du prestataire connecté : photo, identité, badge de vérification d'identité (KYC) et accès à son envoi (#9),
 * Trust Score, statistiques d'activité, et modification des informations personnelles. Chaque bloc a son propre état (chargement, échec,
 * données) : l'échec d'un signal de confiance ne masque pas le reste du profil.
 */
@Component({
  selector: 'app-mon-profil',
  standalone: true,
  imports: [
    NgIf, NgFor, ReactiveFormsModule,
    MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatProgressSpinnerModule, MatSnackBarModule,
    AvatarComponent, BadgeVerificationComponent, TrustScoreComponent, TuileVerificationComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mp">
      <div *ngIf="profil().statut === 'chargement'" class="mp__attente" role="status">
        <mat-spinner diameter="40"></mat-spinner>
        <span>Chargement de votre profil…</span>
      </div>

      <div *ngIf="profil().statut === 'erreur'" class="mp__erreur" role="alert">
        <mat-icon aria-hidden="true">cloud_off</mat-icon>
        <p>{{ messageErreurProfil() }}</p>
        <button mat-stroked-button type="button" class="mp__reessayer" (click)="charger()">Réessayer</button>
      </div>

      <ng-container *ngIf="donneesProfil() as p">
        <!-- ── Héros : photo, identité, vérification, statistiques du profil ─────────── -->
        <section class="mp__heros" aria-labelledby="mp-nom">
          <div class="mp__identite">
            <app-avatar class="mp__avatar" [nom]="p.nom" [photoUrl]="p.photoUrl"></app-avatar>
            <div class="mp__identite-texte">
              <h1 id="mp-nom" class="mp__nom">{{ p.nom }}</h1>
              <p class="mp__email">{{ p.email }}</p>
              <p *ngIf="p.quartierNom" class="mp__quartier">
                <mat-icon aria-hidden="true">place</mat-icon>{{ p.quartierNom }}
              </p>
              <div class="mp__badges">
                <span class="k-chip mp__role">Prestataire</span>
                <app-badge-verification [etat]="verification()"></app-badge-verification>
              </div>
            </div>
          </div>

          <dl class="mp__chiffres">
            <div class="mp__chiffre-bloc mp__note">
              <dt class="mp__libelle">Note moyenne</dt>
              <dd class="mp__valeur">
                <span class="mp__chiffre">{{ note() }}</span>
                <span class="mp__etoiles" role="img" [attr.aria-label]="libelleEtoiles()">
                  <mat-icon
                    *ngFor="let e of etoiles"
                    aria-hidden="true"
                    class="mp__etoile"
                    [class.mp__etoile--pleine]="e <= etoilesPleines()"
                  >star</mat-icon>
                </span>
              </dd>
            </div>
            <div class="mp__chiffre-bloc mp__evaluations">
              <dt class="mp__libelle">Évaluations</dt>
              <dd class="mp__valeur"><span class="mp__chiffre">{{ p.nbEvaluations }}</span></dd>
            </div>
            <div class="mp__chiffre-bloc mp__services">
              <dt class="mp__libelle">Services publiés</dt>
              <dd class="mp__valeur"><span class="mp__chiffre">{{ p.services.length }}</span></dd>
            </div>
          </dl>
        </section>

        <!-- ── Vérification d'identité : statut et accès à l'envoi de la pièce (#9) ─── -->
        <app-tuile-verification [etat]="verification()"></app-tuile-verification>

        <!-- ── Confiance et activité ─────────────────────────────────────────────── -->
        <div class="mp__grille">
          <app-trust-score perspective="prestataire" [etat]="trustScore()" (reessayer)="chargerTrustScore(p.id)"></app-trust-score>

          <section class="mp__activite" aria-labelledby="mp-activite">
            <h2 id="mp-activite" class="mp__titre-section">Statistiques d'activité</h2>
            <p class="mp__texte-section">Demandes que vos clients vous ont adressées sur Kartier.</p>

            <div *ngIf="statistiques().statut === 'chargement'" class="mp__stats-attente" role="status">
              <mat-spinner diameter="24"></mat-spinner><span>Chargement des statistiques…</span>
            </div>
            <div *ngIf="statistiques().statut === 'erreur'" class="mp__stats-erreur" role="alert">
              <p>Statistiques indisponibles : {{ messageErreurStatistiques() }}</p>
              <button mat-stroked-button type="button" class="mp__stats-reessayer" (click)="chargerStatistiques()">
                Réessayer
              </button>
            </div>
            <div *ngIf="donneesStatistiques() as s" class="mp__stats">
              <div class="k-stat-card mp__stat">
                <div class="k-stat-icon mp__stat-icone mp__stat-icone--info" aria-hidden="true"><mat-icon>inbox</mat-icon></div>
                <span class="k-stat-value">{{ s.totalDemandes }}</span>
                <span class="k-stat-label">Demandes reçues</span>
              </div>
              <div class="k-stat-card mp__stat">
                <div class="k-stat-icon mp__stat-icone mp__stat-icone--succes" aria-hidden="true"><mat-icon>task_alt</mat-icon></div>
                <span class="k-stat-value">{{ s.demandesTerminees }}</span>
                <span class="k-stat-label">Prestations réalisées</span>
              </div>
            </div>
          </section>
        </div>

        <!-- ── Informations personnelles ─────────────────────────────────────────── -->
        <section class="mp__section" aria-labelledby="mp-infos">
          <h2 id="mp-infos" class="mp__titre-section">Informations personnelles</h2>
          <p class="mp__texte-section">Ces informations sont visibles sur votre profil public.</p>

          <form class="mp__formulaire" [formGroup]="formulaire" (ngSubmit)="enregistrer()" novalidate>
            <div class="mp__ligne">
              <mat-form-field appearance="outline">
                <mat-label>Nom complet</mat-label>
                <input matInput formControlName="nom" autocomplete="name" required [attr.maxlength]="contraintes.nomMax" />
                <mat-error *ngIf="formulaire.controls.nom.hasError('vide')">Le nom est obligatoire.</mat-error>
                <mat-error *ngIf="formulaire.controls.nom.hasError('minlength')">
                  Au moins {{ contraintes.nomMin }} caractères.
                </mat-error>
                <mat-error *ngIf="formulaire.controls.nom.hasError('maxlength')">
                  Au plus {{ contraintes.nomMax }} caractères.
                </mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Téléphone</mat-label>
                <input matInput type="tel" formControlName="telephone" autocomplete="tel" />
                <mat-error>Au plus {{ contraintes.telephoneMax }} caractères.</mat-error>
              </mat-form-field>
            </div>

            <mat-form-field appearance="outline">
              <mat-label>Adresse de votre photo de profil</mat-label>
              <input matInput type="url" formControlName="photoUrl" placeholder="https://…" />
              <mat-hint>Adresse https d'une image (facultatif).</mat-hint>
              <mat-error *ngIf="formulaire.controls.photoUrl.hasError('urlHttps')">
                Indiquez une adresse commençant par https://
              </mat-error>
              <mat-error *ngIf="formulaire.controls.photoUrl.hasError('maxlength')">
                Au plus {{ contraintes.photoUrlMax }} caractères.
              </mat-error>
            </mat-form-field>

            <div class="mp__actions">
              <button
                mat-flat-button
                type="submit"
                class="k-btn-primary mp__enregistrer"
                [disabled]="enregistrement() || formulaire.pristine"
              >
                <mat-spinner *ngIf="enregistrement()" diameter="18"></mat-spinner>
                <mat-icon *ngIf="!enregistrement()" aria-hidden="true">save</mat-icon>
                {{ enregistrement() ? 'Enregistrement…' : 'Enregistrer les modifications' }}
              </button>
            </div>
          </form>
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
    .mp { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }

    .mp__attente {
      display: flex; flex-direction: column; align-items: center; gap: 12px;
      padding: 64px 16px; color: var(--k-text-2); font-size: 14px;
    }
    .mp__erreur {
      display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center;
      padding: 48px 16px;
      background: var(--k-danger-bg);
      border: 1px solid var(--k-danger-border);
      border-radius: 18px;
      color: var(--k-danger-strong);
    }
    .mp__erreur p { margin: 0; font-size: 14px; }
    .mp__reessayer {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }

    /* ── Héros (zone « chrome », sombre dans les deux thèmes) ───────────────── */
    .mp__heros {
      background: var(--k-chrome);
      backdrop-filter: var(--k-glass-blur);
      border-radius: 24px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .mp__identite { display: flex; align-items: center; gap: 16px; }
    .mp__avatar {
      width: 72px; height: 72px; flex-shrink: 0;
      border-radius: 20px;
      background: linear-gradient(135deg, var(--k-primary-500), var(--k-primary-600));
      color: var(--k-on-primary);
      font-family: var(--fd);
      font-size: 26px;
      font-weight: 700;
      box-shadow: 0 8px 20px rgba(var(--k-primary-rgb), 0.35);
    }
    .mp__identite-texte { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
    .mp__nom {
      font-family: var(--fd); font-size: 22px; font-weight: 700; letter-spacing: -0.03em;
      color: rgb(var(--k-on-chrome-rgb)); margin: 0; overflow-wrap: anywhere;
    }
    .mp__email, .mp__quartier { margin: 0; font-size: 13px; color: rgba(var(--k-on-chrome-rgb), 0.72); overflow-wrap: anywhere; }
    .mp__quartier { display: flex; align-items: center; gap: 4px; }
    .mp__quartier mat-icon { font-size: 15px; width: 15px; height: 15px; }
    .mp__badges { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 4px; }
    .mp__role {
      padding: 3px 10px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--k-primary-500);
      background: rgba(var(--k-primary-rgb), 0.15);
    }

    .mp__chiffres {
      margin: 0;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      background: rgba(var(--k-on-chrome-rgb), 0.04);
      border: 1px solid rgba(var(--k-on-chrome-rgb), 0.08);
      border-radius: 16px;
      padding: 14px 4px;
    }
    .mp__chiffre-bloc {
      display: flex; flex-direction: column-reverse; align-items: center; gap: 4px;
      text-align: center; padding: 0 8px;
    }
    .mp__chiffre-bloc + .mp__chiffre-bloc { border-left: 1px solid rgba(var(--k-on-chrome-rgb), 0.08); }
    .mp__libelle { font-size: 11px; color: rgba(var(--k-on-chrome-rgb), 0.72); }
    .mp__valeur { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 4px; }
    .mp__chiffre {
      font-family: var(--fd); font-size: 24px; font-weight: 700; line-height: 1;
      letter-spacing: -0.03em; color: rgb(var(--k-on-chrome-rgb));
    }
    .mp__etoiles { display: flex; gap: 1px; }
    .mp__etoile { font-size: 14px; width: 14px; height: 14px; color: rgba(var(--k-on-chrome-rgb), 0.2); }
    .mp__etoile--pleine { color: var(--k-star); }

    /* ── Confiance et activité ───────────────────────────────────────────────── */
    .mp__grille { display: grid; grid-template-columns: 1fr; gap: 20px; align-items: start; }
    .mp__activite, .mp__section {
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      border: 1px solid var(--k-card-border);
      border-radius: 20px;
      padding: 20px;
    }
    .mp__titre-section {
      font-family: var(--fd); font-size: 17px; font-weight: 700; letter-spacing: -0.02em;
      color: var(--k-text-strong); margin: 0 0 4px;
    }
    .mp__texte-section { font-size: 13px; color: var(--k-text-2); margin: 0 0 20px; }

    .mp__stats-attente, .mp__stats-erreur {
      display: flex; align-items: center; gap: 12px; flex-wrap: wrap; font-size: 14px; color: var(--k-text-2);
    }
    .mp__stats-erreur p { margin: 0; flex: 1 1 200px; color: var(--k-danger-strong); }
    .mp__stats-reessayer { --mdc-outlined-button-label-text-color: var(--k-on-primary-tint-2); }
    .mp__stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    .mp__stat { padding: 16px; }
    .mp__stat .k-stat-value { font-family: var(--fd); font-size: 28px; }
    .mp__stat-icone { width: 40px; height: 40px; border-radius: 12px; }
    .mp__stat-icone--info { background: rgba(var(--k-info-rgb), 0.12); color: var(--k-info-strong); }
    .mp__stat-icone--succes { background: rgba(var(--k-success-rgb), 0.12); color: var(--k-success-text); }

    /* ── Formulaire ──────────────────────────────────────────────────────────── */
    .mp__formulaire { display: flex; flex-direction: column; gap: 8px; }
    .mp__formulaire mat-form-field { width: 100%; }
    .mp__ligne { display: grid; grid-template-columns: 1fr; gap: 8px 12px; }
    .mp__actions { display: flex; justify-content: flex-end; margin-top: 8px; }
    .mp__enregistrer mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .mp__enregistrer mat-spinner { display: inline-block; margin-right: 8px; vertical-align: middle; }

    @media (min-width: 640px) {
      .mp__ligne { grid-template-columns: 1fr 1fr; }
      .mp__heros { padding: 28px; }
      .mp__avatar { width: 88px; height: 88px; font-size: 30px; }
      .mp__chiffre { font-size: 28px; }
    }
    @media (min-width: 768px) {
      :host { padding: 32px 40px; }
      .mp__activite, .mp__section { padding: 28px; }
    }
    @media (min-width: 1200px) {
      .mp__grille { grid-template-columns: 3fr 2fr; }
    }
  `],
})
export class MonProfilComponent implements OnInit {
  private readonly profils = inject(PROFIL_PRESTATAIRE_REPOSITORY);
  private readonly confiance = inject(CONFIANCE_PRESTATAIRE_REPOSITORY);
  private readonly verificationIdentite = inject(VERIFICATION_IDENTITE_REPOSITORY);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly contraintes = CONTRAINTES;
  readonly etoiles = ETOILES;

  readonly profil = signal<EtatChargement<ProfilPrestataire>>(EN_CHARGEMENT);
  readonly trustScore = signal<EtatChargement<TrustScore>>(EN_CHARGEMENT);
  readonly verification = signal<EtatChargement<DossierKyc>>(EN_CHARGEMENT);
  readonly statistiques = signal<EtatChargement<StatistiquesPrestataire>>(EN_CHARGEMENT);
  readonly enregistrement = signal(false);

  readonly donneesProfil = computed(() => {
    const etat = this.profil();
    return etat.statut === 'pret' ? etat.donnees : null;
  });
  readonly donneesStatistiques = computed(() => {
    const etat = this.statistiques();
    return etat.statut === 'pret' ? etat.donnees : null;
  });
  readonly messageErreurProfil = computed(() => messageDe(this.profil()));
  readonly messageErreurStatistiques = computed(() => messageDe(this.statistiques()));

  readonly note = computed(() => {
    const note = this.donneesProfil()?.noteMoyenne ?? null;
    return note === null ? '—' : FORMAT_NOTE.format(note);
  });
  readonly etoilesPleines = computed(() => Math.round(this.donneesProfil()?.noteMoyenne ?? 0));
  readonly libelleEtoiles = computed(() =>
    this.donneesProfil()?.noteMoyenne == null ? 'Pas encore de note' : `Note moyenne : ${this.note()} sur 5`,
  );

  readonly formulaire = this.fb.group({
    nom: this.fb.control('', [nonVide, minLongueurNettoyee(CONTRAINTES.nomMin), maxLongueurNettoyee(CONTRAINTES.nomMax)]),
    telephone: this.fb.control('', maxLongueurNettoyee(CONTRAINTES.telephoneMax)),
    photoUrl: this.fb.control('', [urlHttps, maxLongueurNettoyee(CONTRAINTES.photoUrlMax)]),
  });

  ngOnInit(): void {
    this.charger();
  }

  /** Charge tout le profil : identité (puis Trust Score), vérification et statistiques, en parallèle. */
  charger(): void {
    this.chargerProfil();
    this.chargerVerification();
    this.chargerStatistiques();
  }

  chargerTrustScore(prestataireId: string): void {
    this.trustScore.set(EN_CHARGEMENT);
    this.confiance
      .trustScore(prestataireId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (score) => this.trustScore.set(etatPret(score)),
        error: (erreur: unknown) =>
          this.trustScore.set(etatErreur(messageErreurHttp(erreur, 'Trust Score indisponible pour le moment.'))),
      });
  }

  chargerStatistiques(): void {
    this.statistiques.set(EN_CHARGEMENT);
    this.profils
      .mesStatistiques()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (statistiques) => this.statistiques.set(etatPret(statistiques)),
        error: (erreur: unknown) =>
          this.statistiques.set(etatErreur(messageErreurHttp(erreur, 'réessayez dans un instant.'))),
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
    const { nom, telephone, photoUrl } = this.formulaire.getRawValue();
    this.enregistrement.set(true);
    this.profils
      .mettreAJour({ nom: nom.trim(), telephone: telephone.trim(), photoUrl: photoUrl.trim() })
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

  private chargerProfil(): void {
    this.profil.set(EN_CHARGEMENT);
    this.profils
      .monProfil()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (profil) => {
          this.profil.set(etatPret(profil));
          this.remplirFormulaire(profil);
          this.chargerTrustScore(profil.id);
        },
        error: (erreur: unknown) =>
          this.profil.set(etatErreur(messageErreurHttp(erreur, 'Impossible de charger votre profil.'))),
      });
  }

  private chargerVerification(): void {
    this.verification.set(EN_CHARGEMENT);
    this.verificationIdentite
      .monDossier()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (dossier) => this.verification.set(etatPret(dossier)),
        error: (erreur: unknown) =>
          this.verification.set(etatErreur(messageErreurHttp(erreur, 'Statut de vérification indisponible.'))),
      });
  }

  private remplirFormulaire(profil: ProfilPrestataire): void {
    this.formulaire.reset({
      nom: profil.nom,
      telephone: profil.telephone ?? '',
      photoUrl: profil.photoUrl ?? '',
    });
  }
}

function messageDe<T>(etat: EtatChargement<T>): string {
  return etat.statut === 'erreur' ? etat.message : '';
}
