import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Observable, Subject, catchError, map, of, startWith, switchMap } from 'rxjs';
import { messageErreurHttp } from '../../../../core/http/message-erreur';
import { AvatarComponent } from '../../../../shared/avatar/avatar.component';
import { EN_CHARGEMENT, EtatChargement, donneesDe, etatErreur, etatPret } from '../../../../shared/etat/etat-chargement';
import { TrustScoreComponent } from '../../../../shared/trust-score/trust-score.component';
import { LIBELLE_COMPTE_VERIFIE, TrustScore, compteVerifie } from '../../../../shared/trust-score/trust-score.model';
import { FichePrestataire, PresentationNote, presentationNote } from '../../domain/models/fiche-prestataire.model';
import { FICHES_PRESTATAIRES_REPOSITORY } from '../../domain/repositories/client.repositories';
import { AvisRecusComponent } from '../components/avis-recus.component';
import { ServicesFicheComponent } from '../components/services-fiche.component';

const ETOILES = [1, 2, 3, 4, 5] as const;

/** Une lecture traduite en état : chargement, puis données ou message d'échec (jamais celui d'une 5xx). */
function enEtat<T>(lecture: Observable<T>, messageParDefaut: string): Observable<EtatChargement<T>> {
  return lecture.pipe(
    map((donnees) => etatPret(donnees)),
    catchError((erreur: unknown) => of(etatErreur(messageErreurHttp(erreur, messageParDefaut)))),
    startWith(EN_CHARGEMENT),
  );
}

/**
 * Fiche publique d'un prestataire, telle qu'un client la voit avant de le solliciter (ouverte depuis la recherche) :
 * identité et quartier, badge « Compte vérifié par Kartier » quand le serveur l'affirme, Trust Score lu en niveau de
 * confiance, services et avis révélés. Aucune coordonnée (backend #81) : la mise en relation passe par Kartier.
 *
 * La fiche et le Trust Score se lisent en parallèle, chacun avec son état : l'échec du score ne masque pas la fiche.
 * Une lecture plus récente (autre prestataire dans l'adresse, nouvel essai) remplace toujours la précédente.
 */
@Component({
  selector: 'app-fiche-prestataire',
  standalone: true,
  imports: [
    NgFor, NgIf, RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule,
    AvatarComponent, TrustScoreComponent, ServicesFicheComponent, AvisRecusComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fp">
      <a class="fp__retour" routerLink="/client/recherche">
        <mat-icon aria-hidden="true">arrow_back</mat-icon>Retour à la recherche
      </a>

      <div *ngIf="fiche().statut === 'chargement'" class="fp__attente" role="status">
        <mat-spinner diameter="40"></mat-spinner>
        <span>Chargement du profil…</span>
      </div>

      <div *ngIf="fiche().statut === 'erreur'" class="fp__erreur" role="alert">
        <mat-icon aria-hidden="true">cloud_off</mat-icon>
        <p>{{ messageErreur() }}</p>
        <button mat-stroked-button type="button" class="fp__reessayer" (click)="reessayer()">Réessayer</button>
      </div>

      <ng-container *ngIf="donneesFiche() as f">
        <!-- ── Héros : identité, vérification du compte, note (zone « chrome », sombre dans les deux thèmes) ── -->
        <section class="fp__heros" aria-labelledby="fp-nom">
          <div class="fp__identite">
            <app-avatar class="fp__avatar" [nom]="f.nom" [photoUrl]="f.photoUrl"></app-avatar>
            <div class="fp__identite-texte">
              <h1 id="fp-nom" class="fp__nom">{{ f.nom }}</h1>
              <p *ngIf="f.quartierNom" class="fp__quartier">
                <mat-icon aria-hidden="true">place</mat-icon>{{ f.quartierNom }}
              </p>
              <div *ngIf="verifie()" class="fp__badges">
                <span class="k-chip fp__verifie">
                  <mat-icon class="fp__verifie-icone" aria-hidden="true">verified</mat-icon>
                  <span class="fp__verifie-libelle">{{ libelleCompteVerifie }}</span>
                </span>
              </div>
            </div>
          </div>

          <dl class="fp__chiffres">
            <div *ngIf="note() as n" class="fp__chiffre-bloc">
              <dt class="fp__libelle">Note moyenne</dt>
              <dd class="fp__valeur">
                <span class="fp__chiffre">{{ n.valeur }}</span>
                <span class="fp__etoiles" role="img" [attr.aria-label]="n.libelleAccessible">
                  <mat-icon
                    *ngFor="let e of etoiles"
                    aria-hidden="true"
                    class="fp__etoile"
                    [class.fp__etoile--pleine]="e <= n.etoilesPleines"
                  >star</mat-icon>
                </span>
              </dd>
            </div>
            <div class="fp__chiffre-bloc">
              <dt class="fp__libelle">Avis révélés</dt>
              <dd class="fp__valeur"><span class="fp__chiffre">{{ f.nbEvaluations }}</span></dd>
            </div>
            <div class="fp__chiffre-bloc">
              <dt class="fp__libelle">Services publiés</dt>
              <dd class="fp__valeur"><span class="fp__chiffre">{{ f.services.length }}</span></dd>
            </div>
          </dl>
        </section>

        <!-- ── Confiance et services ───────────────────────────────────────────────── -->
        <div class="fp__grille">
          <app-trust-score perspective="client" [etat]="trustScore()" (reessayer)="chargerTrustScore()"></app-trust-score>

          <section class="fp__section" aria-labelledby="fp-services">
            <h2 id="fp-services" class="fp__titre-section">Services proposés</h2>
            <p class="fp__texte-section">Les prestations que {{ f.nom }} propose sur Kartier.</p>
            <app-services-fiche [services]="f.services"></app-services-fiche>
          </section>
        </div>

        <section class="fp__section" aria-labelledby="fp-avis">
          <h2 id="fp-avis" class="fp__titre-section">Avis des clients</h2>
          <p class="fp__texte-section">
            Seuls les avis révélés apparaissent : un avis est publié quand le client et le prestataire se sont notés l’un
            l’autre, ou au plus tard 72 h après la fin de la prestation.
          </p>
          <app-avis-recus [avis]="f.avis" vide="Aucun avis révélé pour l’instant."></app-avis-recus>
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
    .fp { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }

    .fp__retour {
      align-self: flex-start;
      display: inline-flex; align-items: center; gap: 6px;
      font-size: 14px; font-weight: 600; text-decoration: none;
      color: var(--k-on-primary-tint-2);
      border-radius: 8px;
    }
    .fp__retour mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .fp__retour:hover { text-decoration: underline; }
    .fp__retour:focus-visible { outline: 2px solid var(--k-primary-500); outline-offset: 2px; }

    .fp__attente {
      display: flex; flex-direction: column; align-items: center; gap: 12px;
      padding: 64px 16px; color: var(--k-text-2); font-size: 14px;
    }
    .fp__erreur {
      display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center;
      padding: 48px 16px;
      background: var(--k-danger-bg);
      border: 1px solid var(--k-danger-border);
      border-radius: 18px;
      color: var(--k-danger-strong);
    }
    .fp__erreur p { margin: 0; font-size: 14px; }
    .fp__reessayer {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }

    /* ── Héros (zone « chrome », sombre dans les deux thèmes, comme les profils prestataire et client) ── */
    .fp__heros {
      background: var(--k-chrome);
      backdrop-filter: var(--k-glass-blur);
      border-radius: 24px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .fp__identite { display: flex; align-items: center; gap: 16px; }
    .fp__avatar {
      width: 72px; height: 72px; flex-shrink: 0;
      border-radius: 20px;
      background: linear-gradient(135deg, var(--k-primary-500), var(--k-primary-600));
      color: var(--k-on-primary);
      font-family: var(--fd);
      font-size: 26px;
      font-weight: 700;
      box-shadow: 0 8px 20px rgba(var(--k-primary-rgb), 0.35);
    }
    .fp__identite-texte { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
    .fp__nom {
      font-family: var(--fd); font-size: 22px; font-weight: 700; letter-spacing: -0.03em;
      color: rgb(var(--k-on-chrome-rgb)); margin: 0; overflow-wrap: anywhere;
    }
    .fp__quartier {
      margin: 0; display: flex; align-items: center; gap: 4px;
      font-size: 13px; color: rgba(var(--k-on-chrome-rgb), 0.72); overflow-wrap: anywhere;
    }
    .fp__quartier mat-icon { font-size: 15px; width: 15px; height: 15px; flex-shrink: 0; }
    .fp__badges { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 4px; }
    .fp__verifie {
      gap: 4px; padding: 3px 10px 3px 7px;
      font-size: 11px; font-weight: 700; letter-spacing: 0.02em;
      background: rgba(var(--k-success-rgb), 0.16); color: var(--k-success-on-chrome);
    }
    .fp__verifie-icone { font-size: 14px; width: 14px; height: 14px; }

    .fp__chiffres {
      margin: 0;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      background: rgba(var(--k-on-chrome-rgb), 0.04);
      border: 1px solid rgba(var(--k-on-chrome-rgb), 0.08);
      border-radius: 16px;
      padding: 14px 4px;
    }
    .fp__chiffre-bloc {
      display: flex; flex-direction: column-reverse; align-items: center; gap: 4px;
      text-align: center; padding: 0 8px;
    }
    .fp__chiffre-bloc + .fp__chiffre-bloc { border-left: 1px solid rgba(var(--k-on-chrome-rgb), 0.08); }
    .fp__libelle { font-size: 11px; color: rgba(var(--k-on-chrome-rgb), 0.72); }
    .fp__valeur { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 4px; }
    .fp__chiffre {
      font-family: var(--fd); font-size: 24px; font-weight: 700; line-height: 1;
      letter-spacing: -0.03em; color: rgb(var(--k-on-chrome-rgb));
    }
    .fp__etoiles { display: flex; gap: 1px; }
    .fp__etoile { font-size: 14px; width: 14px; height: 14px; color: rgba(var(--k-on-chrome-rgb), 0.2); }
    .fp__etoile--pleine { color: var(--k-star); }

    /* ── Confiance, services, avis ───────────────────────────────────────────── */
    .fp__grille { display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; align-items: start; }
    .fp__section {
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      border: 1px solid var(--k-card-border);
      border-radius: 20px;
      padding: 20px;
      min-width: 0;
    }
    .fp__titre-section {
      font-family: var(--fd); font-size: 17px; font-weight: 700; letter-spacing: -0.02em;
      color: var(--k-text-strong); margin: 0 0 4px;
    }
    .fp__texte-section { font-size: 13px; line-height: 1.5; color: var(--k-text-2); margin: 0 0 16px; overflow-wrap: anywhere; }

    @media (min-width: 640px) {
      .fp__heros { padding: 28px; }
      .fp__avatar { width: 88px; height: 88px; font-size: 30px; }
      .fp__chiffre { font-size: 28px; }
    }
    @media (min-width: 768px) {
      :host { padding: 32px 40px; }
      .fp__section { padding: 28px; }
    }
    @media (min-width: 1200px) {
      .fp__grille { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); }
    }
  `],
})
export class FichePrestataireComponent {
  private readonly depot = inject(FICHES_PRESTATAIRES_REPOSITORY);

  readonly etoiles = ETOILES;
  readonly libelleCompteVerifie = LIBELLE_COMPTE_VERIFIE;

  readonly fiche = signal<EtatChargement<FichePrestataire>>(EN_CHARGEMENT);
  readonly trustScore = signal<EtatChargement<TrustScore>>(EN_CHARGEMENT);

  readonly donneesFiche = computed(() => donneesDe(this.fiche()));
  readonly messageErreur = computed(() => {
    const etat = this.fiche();
    return etat.statut === 'erreur' ? etat.message : '';
  });
  readonly note = computed((): PresentationNote | null => {
    const fiche = this.donneesFiche();
    return fiche === null ? null : presentationNote(fiche);
  });
  /** Badge seulement si le serveur l'affirme : ni pendant la lecture, ni en échec, ni pour un compte non vérifié. */
  readonly verifie = computed(() => {
    const trustScore = donneesDe(this.trustScore());
    return trustScore !== null && compteVerifie(trustScore) === true;
  });

  /** Prestataire de l'adresse ; lectures demandées, `switchMap` abandonnant la précédente. */
  private prestataireId = '';
  private readonly lecturesFiche = new Subject<string>();
  private readonly lecturesTrustScore = new Subject<string>();

  constructor() {
    this.lecturesFiche
      .pipe(
        switchMap((id) => enEtat(this.depot.fiche(id), 'Le profil de ce prestataire n’a pas pu être chargé.')),
        takeUntilDestroyed(),
      )
      .subscribe((etat) => this.fiche.set(etat));
    this.lecturesTrustScore
      .pipe(
        switchMap((id) => enEtat(this.depot.trustScore(id), 'Trust Score indisponible pour le moment.')),
        takeUntilDestroyed(),
      )
      .subscribe((etat) => this.trustScore.set(etat));
    inject(ActivatedRoute)
      .paramMap.pipe(map((parametres) => parametres.get('id') ?? ''), takeUntilDestroyed())
      .subscribe((id) => {
        this.prestataireId = id;
        this.lecturesFiche.next(id);
        this.lecturesTrustScore.next(id);
      });
  }

  /** Nouvel essai après l'échec de la fiche ; le Trust Score n'est relu que s'il avait échoué lui aussi. */
  reessayer(): void {
    this.lecturesFiche.next(this.prestataireId);
    if (this.trustScore().statut === 'erreur') {
      this.chargerTrustScore();
    }
  }

  chargerTrustScore(): void {
    this.lecturesTrustScore.next(this.prestataireId);
  }
}
