import { ChangeDetectionStrategy, Component, DestroyRef, Injector, OnInit, computed, inject, signal } from '@angular/core';
import { NgIf } from '@angular/common';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { EMPTY, Observable, catchError, filter, switchMap, tap } from 'rxjs';
import { messageErreurHttp } from '../../../../core/http/message-erreur';
import { Confirmation, DemandeConfirmation } from '../../../../shared/confirmation/confirmation';
import { EN_CHARGEMENT, EtatChargement, etatErreur, etatPret } from '../../../../shared/etat/etat-chargement';
import {
  DossiersParPrestataire,
  VueAnnuaire,
  compterParVue,
  indexerDossiers,
  kycDe,
  libelleVue,
  paginer,
  selectionner,
} from '../../domain/models/annuaire.model';
import { Compte, estPrestataire } from '../../domain/models/compte.model';
import { DossierKyc } from '../../domain/models/dossier-kyc.model';
import { COMPTES_REPOSITORY, KYC_ADMIN_REPOSITORY } from '../../domain/repositories/utilisateurs.repositories';
import {
  confirmationActivation,
  confirmationVerification,
  messageApresActivation,
  messageApresDecision,
  messageApresVerification,
} from '../actions-comptes';
import { ChargeurTrustScores } from '../chargeur-trust-scores';
import { DonneesExamen, ExamenKycComponent, ResultatExamen } from '../components/examen-kyc.component';
import { FiltreAnnuaireComponent } from '../components/filtre-annuaire.component';
import { PaginationComponent } from '../components/pagination.component';
import { DonneesProfilPublic, ProfilPublicComponent } from '../components/profil-public.component';
import { ActionCompte, ExamenDemande, LigneCompte, TableauComptesComponent } from '../components/tableau-comptes.component';

const AUCUN_COMPTE: readonly Compte[] = [];

/** Largeur des boîtes de l'annuaire : jamais plus large que l'écran, marges comprises. */
const LARGEUR_MAX_BOITE = 'calc(100vw - 32px)';

/**
 * Annuaire des utilisateurs de l'administration : comptes de la plateforme, pièces d'identité des prestataires (examen
 * et décision) et leur Trust Score. Chaque source a son état (chargement, échec, données) : l'échec de la lecture des
 * dossiers KYC n'empêche pas d'administrer les comptes. Le serveur fait autorité : la ligne affichée après une action est
 * celle qu'il renvoie, et toute action qui change un compte passe par une confirmation.
 */
@Component({
  selector: 'app-users-list',
  standalone: true,
  imports: [
    // MatDialogModule fournit MatDialog (et l'overlay) dans l'injecteur de la page, enfant de celui de la route : les
    // boîtes ouvertes ici sont créées dans l'environnement de la route et y trouvent ses ports. Le MatDialog racine les
    // créerait dans l'environnement racine (NullInjectorError), l'option `injector` n'y changeant rien.
    NgIf, MatButtonModule, MatDialogModule, MatIconModule, MatProgressSpinnerModule,
    FiltreAnnuaireComponent, PaginationComponent, TableauComptesComponent,
  ],
  providers: [ChargeurTrustScores],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ul">
      <header class="ul__entete">
        <div>
          <h1 class="ul__titre">Utilisateurs</h1>
          <p class="ul__sous-titre">Comptes, pièces d’identité et confiance des prestataires</p>
        </div>
        <button
          mat-stroked-button
          type="button"
          class="ul__actualiser"
          [disabled]="comptes().statut === 'chargement'"
          (click)="charger()"
        >
          <mat-icon aria-hidden="true">refresh</mat-icon>
          Actualiser
        </button>
      </header>

      <div *ngIf="comptes().statut === 'chargement'" class="ul__attente" role="status">
        <mat-spinner diameter="40"></mat-spinner>
        <span>Chargement des comptes…</span>
      </div>

      <div *ngIf="comptes().statut === 'erreur'" class="ul__erreur" role="alert">
        <mat-icon aria-hidden="true">cloud_off</mat-icon>
        <p>{{ messageComptes() }}</p>
        <button mat-stroked-button type="button" class="ul__reessayer" (click)="charger()">Réessayer</button>
      </div>

      <ng-container *ngIf="comptes().statut === 'pret'">
        <div *ngIf="dossiers().statut === 'erreur'" class="ul__alerte" role="alert">
          <mat-icon aria-hidden="true">gpp_maybe</mat-icon>
          <p>Les pièces d’identité n’ont pas pu être chargées : {{ messageDossiers() }}</p>
          <button mat-stroked-button type="button" class="ul__reessayer" (click)="lireDossiers()">Réessayer</button>
        </div>

        <div *ngIf="piecesASignaler() as nombre" class="ul__file">
          <mat-icon aria-hidden="true">hourglass_top</mat-icon>
          <p>{{ nombre }} {{ nombre > 1 ? 'pièces d’identité attendent' : 'pièce d’identité attend' }} un examen.</p>
          <button mat-flat-button type="button" class="ul__examiner" (click)="changerVue('A_EXAMINER')">Les afficher</button>
        </div>

        <div *ngIf="tousLesComptes().length === 0; else annuaire" class="ul__vide">
          <div class="ul__vide-icone" aria-hidden="true"><mat-icon>group</mat-icon></div>
          <p class="ul__vide-titre">Aucun compte pour l’instant</p>
          <p class="ul__vide-texte">Les inscriptions des clients et des prestataires apparaîtront ici.</p>
        </div>

        <ng-template #annuaire>
          <app-filtre-annuaire
            class="ul__filtre"
            [compte]="compte()"
            [vue]="vue()"
            [recherche]="recherche()"
            (vueChange)="changerVue($event)"
            (rechercheChange)="rechercher($event)"
          ></app-filtre-annuaire>

          <p class="ul__masque" aria-live="polite">{{ annonceResultats() }}</p>

          <app-tableau-comptes
            *ngIf="page().total > 0; else aucun"
            [lignes]="lignes()"
            [actionsEnCours]="actionsEnCours()"
            (activation)="basculerActivation($event)"
            (verification)="basculerVerification($event)"
            (examiner)="examiner($event)"
            (profil)="voirProfil($event)"
            (relancerTrustScore)="relancerTrustScore($event)"
          ></app-tableau-comptes>

          <ng-template #aucun>
            <div class="ul__aucun">
              <p>{{ messageAucun() }}</p>
              <button *ngIf="recherche().trim() !== ''" mat-button type="button" class="ul__lien" (click)="rechercher('')">
                Effacer la recherche
              </button>
              <button
                *ngIf="recherche().trim() === '' && vue() !== 'TOUS'"
                mat-button
                type="button"
                class="ul__lien"
                (click)="changerVue('TOUS')"
              >
                Voir tous les comptes
              </button>
            </div>
          </ng-template>

          <app-pagination class="ul__pagination" [page]="page()" libelle="Pages de l’annuaire" (pageChange)="numeroPage.set($event)"></app-pagination>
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
      font-family: var(--fb);
    }

    .ul { max-width: 1280px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; }
    .ul__entete { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px; }
    .ul__titre {
      font-family: var(--fd);
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: var(--k-text-strong);
      margin: 0 0 4px;
    }
    .ul__sous-titre { font-size: 14px; color: var(--k-text-2); margin: 0; }
    .ul__actualiser {
      --mdc-outlined-button-label-text-color: var(--k-on-primary-tint-2);
      --mdc-outlined-button-outline-color: rgba(var(--k-primary-rgb), 0.45);
    }

    .ul__attente {
      display: flex; flex-direction: column; align-items: center; gap: 12px;
      padding: 64px 16px; color: var(--k-text-2); font-size: 14px;
    }
    .ul__erreur {
      display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center;
      padding: 48px 16px;
      background: var(--k-danger-bg);
      border: 1px solid var(--k-danger-border);
      border-radius: 18px;
      color: var(--k-danger-strong);
    }
    .ul__erreur p { margin: 0; font-size: 14px; }
    .ul__alerte, .ul__file {
      display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px;
      padding: 12px 16px;
      border-radius: 14px;
      font-size: 14px;
    }
    .ul__alerte p, .ul__file p { flex: 1 1 220px; margin: 0; }
    .ul__alerte { background: var(--k-danger-bg); border: 1px solid var(--k-danger-border); color: var(--k-danger-strong); }
    .ul__file { background: var(--k-warning-bg); color: var(--k-warning-text); font-weight: 600; }
    /* Libellés de boutons Material lisibles (AA) dans les deux thèmes : la couleur primaire brute ne l'est pas (#32). */
    .ul__reessayer {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }
    .ul__examiner {
      --mdc-filled-button-container-color: var(--k-inverse);
      --mdc-filled-button-label-text-color: var(--k-on-inverse);
    }
    .ul__lien { --mdc-text-button-label-text-color: var(--k-on-primary-tint-2); }

    .ul__vide { display: flex; flex-direction: column; align-items: center; padding: 64px 16px; text-align: center; }
    .ul__vide-icone {
      width: 80px; height: 80px; border-radius: 24px; margin-bottom: 20px;
      display: flex; align-items: center; justify-content: center;
      background: var(--k-fill);
    }
    .ul__vide-icone mat-icon { font-size: 36px; width: 36px; height: 36px; color: var(--k-text-2); }
    .ul__vide-titre { font-family: var(--fd); font-size: 18px; font-weight: 700; color: var(--k-text-strong); margin: 0 0 8px; }
    .ul__vide-texte { font-size: 14px; color: var(--k-text-2); margin: 0; }

    .ul__aucun {
      display: flex; flex-direction: column; align-items: center; gap: 8px;
      padding: 40px 16px; text-align: center; color: var(--k-text-2); font-size: 14px;
    }
    .ul__aucun p { margin: 0; overflow-wrap: anywhere; }
    .ul__masque {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
    }

    @media (min-width: 768px) {
      .ul__titre { font-size: 24px; }
    }
  `],
})
export class UsersListComponent implements OnInit {
  private readonly comptesDepot = inject(COMPTES_REPOSITORY);
  private readonly kycDepot = inject(KYC_ADMIN_REPOSITORY);
  private readonly trustScores = inject(ChargeurTrustScores);
  private readonly confirmation = inject(Confirmation);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  readonly comptes = signal<EtatChargement<readonly Compte[]>>(EN_CHARGEMENT);
  readonly dossiers = signal<EtatChargement<DossiersParPrestataire>>(EN_CHARGEMENT);
  readonly vue = signal<VueAnnuaire>('TOUS');
  readonly recherche = signal('');
  readonly numeroPage = signal(1);
  /** Comptes dont une action attend la réponse du serveur, avec l'action. */
  readonly actionsEnCours = signal<ReadonlyMap<string, ActionCompte>>(new Map());

  readonly tousLesComptes = computed(() => {
    const etat = this.comptes();
    return etat.statut === 'pret' ? etat.donnees : AUCUN_COMPTE;
  });
  private readonly dossiersConnus = computed(() => {
    const etat = this.dossiers();
    return etat.statut === 'pret' ? etat.donnees : null;
  });
  readonly compte = computed(() => compterParVue(this.tousLesComptes(), this.dossiersConnus()));
  private readonly selection = computed(() =>
    selectionner(this.tousLesComptes(), { vue: this.vue(), recherche: this.recherche() }, this.dossiersConnus()),
  );
  readonly page = computed(() => paginer(this.selection(), this.numeroPage()));
  readonly lignes = computed<readonly LigneCompte[]>(() =>
    this.page().elements.map((compte) => ({
      compte,
      kyc: kycDe(compte, this.dossiers()),
      trustScore: estPrestataire(compte) ? this.trustScores.etatDe(compte.id) : null,
    })),
  );
  private readonly prestatairesAffiches = computed(() => this.page().elements.filter(estPrestataire).map((c) => c.id));

  /** Pièces à examiner, signalées hors de leur vue ; `null` s'il n'y a rien à signaler. */
  readonly piecesASignaler = computed(() => {
    const nombre = this.compte().A_EXAMINER;
    return nombre !== null && nombre > 0 && this.vue() !== 'A_EXAMINER' ? nombre : null;
  });
  readonly messageComptes = computed(() => {
    const etat = this.comptes();
    return etat.statut === 'erreur' ? etat.message : '';
  });
  readonly messageDossiers = computed(() => {
    const etat = this.dossiers();
    return etat.statut === 'erreur' ? etat.message : '';
  });
  readonly annonceResultats = computed(() => {
    const total = this.page().total;
    return `${total} ${total > 1 ? 'comptes' : 'compte'} : ${libelleVue(this.vue())}`;
  });
  readonly messageAucun = computed(() => {
    const recherche = this.recherche().trim();
    if (recherche !== '') {
      return `Aucun compte ne correspond à « ${recherche} » dans « ${libelleVue(this.vue())} ».`;
    }
    return this.vue() === 'A_EXAMINER' ? 'Aucune pièce d’identité à examiner.' : 'Aucun compte dans cette vue.';
  });

  constructor() {
    toObservable(this.prestatairesAffiches)
      .pipe(takeUntilDestroyed())
      .subscribe((ids) => this.trustScores.afficher(ids));
  }

  ngOnInit(): void {
    this.charger();
  }

  /** Lit (ou relit) tout : comptes, pièces d'identité, et les Trust Scores affichés. */
  charger(): void {
    this.comptes.set(EN_CHARGEMENT);
    this.comptesDepot
      .lister()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (comptes) => this.comptes.set(etatPret(comptes)),
        error: (erreur: unknown) => this.comptes.set(etatErreur(messageErreurHttp(erreur, 'Impossible de charger les comptes.'))),
      });
    this.lireDossiers();
    this.trustScores.vider();
  }

  lireDossiers(): void {
    this.dossiers.set(EN_CHARGEMENT);
    this.kycDepot
      .dossiers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (dossiers) => this.dossiers.set(etatPret(indexerDossiers(dossiers))),
        error: (erreur: unknown) => this.dossiers.set(etatErreur(messageErreurHttp(erreur, 'serveur indisponible.'))),
      });
  }

  changerVue(vue: VueAnnuaire): void {
    this.vue.set(vue);
    this.numeroPage.set(1);
  }

  rechercher(recherche: string): void {
    this.recherche.set(recherche);
    this.numeroPage.set(1);
  }

  basculerActivation(compte: Compte): void {
    this.agir(compte, 'activation', confirmationActivation(compte), () => this.comptesDepot.basculerActivation(compte.id))
      .subscribe((enregistre) => {
        this.informer(messageApresActivation(compte, enregistre));
        if (enregistre.actif === compte.actif) {
          this.rechargerComptesSilencieusement();
        }
      });
  }

  basculerVerification(compte: Compte): void {
    const dossier = kycDe(compte, this.dossiers());
    const connu = dossier !== null && dossier.statut === 'pret' ? dossier.donnees : null;
    this.agir(compte, 'verification', confirmationVerification(compte, connu), () => this.comptesDepot.basculerVerification(compte.id))
      .subscribe((enregistre) => {
        this.informer(messageApresVerification(compte, enregistre));
        if (enregistre.verifie === compte.verifie) {
          this.rechargerComptesSilencieusement();
        }
      });
  }

  examiner({ compte, dossier }: ExamenDemande): void {
    this.dialog
      .open<ExamenKycComponent, DonneesExamen, ResultatExamen>(ExamenKycComponent, {
        data: { compte, dossier },
        injector: this.injector,
        width: '720px',
        maxWidth: LARGEUR_MAX_BOITE,
        autoFocus: 'first-tabbable',
        restoreFocus: true,
      })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((resultat) => {
        if (resultat?.statut === 'decide') {
          this.remplacerDossier(resultat.dossier);
          this.informer(messageApresDecision(compte, resultat.dossier));
        } else if (resultat?.statut === 'perime') {
          this.informer(resultat.message);
          this.lireDossiers();
        }
      });
  }

  voirProfil(compte: Compte): void {
    this.dialog.open<ProfilPublicComponent, DonneesProfilPublic>(ProfilPublicComponent, {
      data: { compte },
      injector: this.injector,
      width: '560px',
      maxWidth: LARGEUR_MAX_BOITE,
      autoFocus: 'first-tabbable',
      restoreFocus: true,
    });
  }

  relancerTrustScore(prestataireId: string): void {
    this.trustScores.relire(prestataireId);
  }

  /**
   * Action confirmée sur un compte : une seule à la fois par compte ; la ligne est remplacée par le compte enregistré,
   * et le Trust Score d'un prestataire est relu (il dépend du badge « vérifié »). Un refus est montré tel quel (jamais
   * le message d'une 5xx). Émet le compte enregistré.
   */
  private agir(
    compte: Compte,
    action: ActionCompte,
    demande: DemandeConfirmation,
    appel: () => Observable<Compte>,
  ): Observable<Compte> {
    if (this.actionsEnCours().has(compte.id)) {
      return EMPTY;
    }
    return this.confirmation.demander(demande).pipe(
      filter((confirme) => confirme && !this.actionsEnCours().has(compte.id)),
      tap(() => this.marquerEnCours(compte.id, action)),
      switchMap(() =>
        appel().pipe(
          tap((enregistre) => {
            this.liberer(compte.id);
            this.remplacer(enregistre);
            if (estPrestataire(enregistre)) {
              this.trustScores.relire(enregistre.id);
            }
          }),
          catchError((erreur: unknown) => {
            this.liberer(compte.id);
            this.informer(messageErreurHttp(erreur, 'L’action n’a pas abouti. Réessayez.'));
            return EMPTY;
          }),
        ),
      ),
      takeUntilDestroyed(this.destroyRef),
    );
  }

  /** Relecture après un changement fait ailleurs : la liste reste affichée ; un échec n'efface rien. */
  private rechargerComptesSilencieusement(): void {
    this.comptesDepot
      .lister()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (comptes) => this.comptes.set(etatPret(comptes)), error: () => undefined });
  }

  private remplacer(enregistre: Compte): void {
    this.comptes.update((etat) =>
      etat.statut === 'pret' ? etatPret(etat.donnees.map((c) => (c.id === enregistre.id ? enregistre : c))) : etat,
    );
  }

  private remplacerDossier(dossier: DossierKyc): void {
    this.dossiers.update((etat) =>
      etat.statut === 'pret' ? etatPret(new Map(etat.donnees).set(dossier.prestataireId, dossier)) : etat,
    );
  }

  private marquerEnCours(compteId: string, action: ActionCompte): void {
    this.actionsEnCours.update((enCours) => new Map(enCours).set(compteId, action));
  }

  private liberer(compteId: string): void {
    this.actionsEnCours.update((enCours) => {
      const suivant = new Map(enCours);
      suivant.delete(compteId);
      return suivant;
    });
  }

  private informer(message: string): void {
    this.snackBar.open(message, 'OK', { duration: 4000 });
  }
}
