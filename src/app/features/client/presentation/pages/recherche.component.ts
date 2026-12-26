import { ChangeDetectionStrategy, Component, DestroyRef, Injector, OnInit, computed, inject, signal } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Subject, catchError, map, of, startWith, switchMap } from 'rxjs';
import { messageErreurHttp } from '../../../../core/http/message-erreur';
import { CategorieService } from '../../../../shared/categories/categorie-service';
import { EN_CHARGEMENT, EtatChargement, etatErreur, etatPret } from '../../../../shared/etat/etat-chargement';
import { CENTRE_ABIDJAN, Coordonnees } from '../../../../shared/geo/coordonnees';
import { GEOLOCALISATION, PositionIndisponible } from '../../../../shared/geo/geolocalisation';
import { DemandeClient } from '../../domain/models/demande-client.model';
import { EtatPosition, SourcePosition, messagePositionIndisponible } from '../../domain/models/position-recherche.model';
import {
  CriteresRecherche,
  RAYONS_KM,
  RAYON_PAR_DEFAUT_KM,
  RESULTATS_MAX,
  RayonKm,
  ServiceTrouve,
  filtrerParMotCle,
} from '../../domain/models/service-trouve.model';
import { RECHERCHE_SERVICES_REPOSITORY } from '../../domain/repositories/client.repositories';
import { BarreRechercheComponent } from '../components/barre-recherche.component';
import { CarteResultatComponent } from '../components/carte-resultat.component';
import { FiltreCategoriesComponent } from '../components/filtre-categories.component';
import { DonneesFormulaireDemande, FormulaireDemandeComponent } from '../components/formulaire-demande.component';

const AUCUN_SERVICE: readonly ServiceTrouve[] = [];

/**
 * Recherche de prestataires autour du client : position (appareil, ou centre d'Abidjan sur choix explicite), rayon et
 * catégorie envoyés au serveur, qui renvoie au plus 50 services classés par score de matching (backend #13) ; un
 * mot-clé affine les résultats reçus, sans changer leur ordre. Une recherche plus récente remplace toujours la
 * précédente (la réponse d'une recherche abandonnée est ignorée).
 */
@Component({
  selector: 'app-recherche',
  standalone: true,
  imports: [
    NgFor, NgIf, MatButtonModule, MatDialogModule, MatIconModule, MatProgressSpinnerModule, MatSnackBarModule,
    BarreRechercheComponent, FiltreCategoriesComponent, CarteResultatComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rc">
      <header class="rc__entete">
        <h1 class="rc__titre">Trouver un prestataire</h1>
        <p class="rc__sous-titre">Les services disponibles près de vous, du plus pertinent au moins pertinent</p>
      </header>

      <app-barre-recherche
        [position]="position()"
        [rayon]="rayon()"
        [motCle]="motCle()"
        (localiser)="localiser()"
        (rayonChange)="choisirRayon($event)"
        (motCleChange)="motCle.set($event)"
      ></app-barre-recherche>

      <app-filtre-categories class="rc__categories" [selection]="categorie()" (selectionChange)="choisirCategorie($event)"></app-filtre-categories>

      <div *ngIf="position().statut === 'localisation'" class="rc__attente" role="status">
        <mat-spinner diameter="40"></mat-spinner>
        <span>Localisation en cours…</span>
      </div>

      <div *ngIf="messagePosition() as message" class="rc__position" role="alert">
        <mat-icon aria-hidden="true">location_off</mat-icon>
        <p class="rc__position-message">{{ message }}</p>
        <p class="rc__position-aide">Vous pouvez aussi chercher autour du centre d’Abidjan : les distances seront approchées.</p>
        <div class="rc__position-actions">
          <button mat-stroked-button type="button" class="rc__reessayer-position" (click)="localiser()">Réessayer</button>
          <button mat-flat-button type="button" class="k-btn-primary rc__abidjan" (click)="chercherAutourDAbidjan()">
            Chercher autour du centre d’Abidjan
          </button>
        </div>
      </div>

      <ng-container *ngIf="resultats() as etat">
        <div *ngIf="etat.statut === 'chargement'" class="rc__attente" role="status">
          <mat-spinner diameter="40"></mat-spinner>
          <span>Recherche des prestataires…</span>
        </div>

        <div *ngIf="etat.statut === 'erreur'" class="rc__erreur" role="alert">
          <mat-icon aria-hidden="true">cloud_off</mat-icon>
          <p>{{ messageErreur() }}</p>
          <button mat-stroked-button type="button" class="rc__reessayer" (click)="relancer()">Réessayer</button>
        </div>

        <ng-container *ngIf="etat.statut === 'pret'">
          <div *ngIf="trouves().length === 0" class="rc__vide">
            <div class="rc__vide-icone" aria-hidden="true"><mat-icon>search_off</mat-icon></div>
            <p class="rc__vide-titre">Aucun prestataire disponible dans un rayon de {{ rayon() }}&nbsp;km</p>
            <p class="rc__vide-texte">Élargissez la zone ou choisissez une autre catégorie.</p>
            <button *ngIf="rayonSuperieur() as plusLoin" mat-flat-button type="button" class="k-btn-primary rc__elargir" (click)="choisirRayon(plusLoin)">
              Chercher dans un rayon de {{ plusLoin }}&nbsp;km
            </button>
          </div>

          <ng-container *ngIf="trouves().length > 0">
            <p class="rc__bilan" role="status">{{ bilan() }}</p>

            <div *ngIf="visibles().length === 0" class="rc__aucun">
              <p>Aucun des prestataires trouvés ne correspond à « {{ motCle().trim() }} ».</p>
              <button mat-button type="button" class="rc__effacer" (click)="motCle.set('')">Effacer le mot-clé</button>
            </div>

            <ul class="rc__grille">
              <li *ngFor="let s of visibles(); trackBy: parIdentifiant">
                <app-carte-resultat [service]="s" (demander)="faireUneDemande($event)"></app-carte-resultat>
              </li>
            </ul>

            <p *ngIf="trouves().length >= resultatsMax" class="rc__limite">
              Seuls les {{ resultatsMax }} prestataires les plus pertinents sont affichés : réduisez le rayon ou choisissez une catégorie.
            </p>
          </ng-container>
        </ng-container>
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
    .rc { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; }
    .rc__entete { margin-bottom: 4px; }
    .rc__titre {
      font-family: var(--fd); font-size: 22px; font-weight: 700; letter-spacing: -0.03em;
      color: var(--k-text-strong); margin: 0 0 4px;
    }
    .rc__sous-titre { font-size: 14px; color: var(--k-text-2); margin: 0; }

    .rc__attente {
      display: flex; flex-direction: column; align-items: center; gap: 12px;
      padding: 56px 16px; color: var(--k-text-2); font-size: 14px;
    }
    .rc__position, .rc__erreur {
      display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center;
      padding: 32px 16px;
      border-radius: 18px;
    }
    .rc__position {
      background: var(--k-card);
      backdrop-filter: var(--k-glass-blur);
      border: 1px solid var(--k-card-border);
      color: var(--k-text-strong);
    }
    .rc__position mat-icon { color: var(--k-text-2); font-size: 32px; width: 32px; height: 32px; }
    .rc__position-message { margin: 0; font-size: 15px; font-weight: 600; }
    .rc__position-aide { margin: 0; font-size: 13px; color: var(--k-text-2); }
    .rc__position-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 6px; }
    .rc__reessayer-position {
      --mdc-outlined-button-label-text-color: var(--k-on-primary-tint-2);
      --mdc-outlined-button-outline-color: var(--k-card-border);
    }
    .rc__erreur {
      background: var(--k-danger-bg);
      border: 1px solid var(--k-danger-border);
      color: var(--k-danger-strong);
    }
    .rc__erreur p { margin: 0; font-size: 14px; }
    /* Libellés de boutons Material lisibles (AA) : la couleur primaire brute ne l'est pas en clair (#32). */
    .rc__reessayer {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }

    .rc__vide { display: flex; flex-direction: column; align-items: center; padding: 48px 16px; text-align: center; }
    .rc__vide-icone {
      width: 80px; height: 80px; border-radius: 24px; margin-bottom: 20px;
      display: flex; align-items: center; justify-content: center;
      background: var(--k-fill);
    }
    .rc__vide-icone mat-icon { font-size: 36px; width: 36px; height: 36px; color: var(--k-text-2); }
    .rc__vide-titre { font-family: var(--fd); font-size: 18px; font-weight: 700; color: var(--k-text-strong); margin: 0 0 8px; }
    .rc__vide-texte { font-size: 14px; color: var(--k-text-2); margin: 0 0 16px; }

    .rc__bilan { margin: 0; font-size: 13px; font-weight: 600; color: var(--k-text-2); }
    .rc__aucun {
      display: flex; flex-direction: column; align-items: center; gap: 6px;
      padding: 32px 16px; text-align: center; font-size: 14px; color: var(--k-text-2);
    }
    .rc__aucun p { margin: 0; }
    .rc__effacer { --mdc-text-button-label-text-color: var(--k-on-primary-tint-2); }
    .rc__grille {
      list-style: none; margin: 0; padding: 0;
      display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px;
    }
    .rc__grille:empty { display: none; }
    .rc__limite { margin: 0; font-size: 13px; color: var(--k-text-2); text-align: center; }

    @media (min-width: 700px) {
      .rc__grille { grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); }
    }
    @media (min-width: 768px) {
      :host { padding: 32px 40px; }
      .rc__titre { font-size: 24px; }
    }
  `],
})
export class RechercheComponent implements OnInit {
  private readonly depot = inject(RECHERCHE_SERVICES_REPOSITORY);
  private readonly geolocalisation = inject(GEOLOCALISATION);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  readonly resultatsMax = RESULTATS_MAX;
  readonly position = signal<EtatPosition>({ statut: 'localisation' });
  readonly rayon = signal<RayonKm>(RAYON_PAR_DEFAUT_KM);
  readonly categorie = signal<CategorieService | null>(null);
  readonly motCle = signal('');
  /** `null` tant qu'aucune recherche n'est partie (position inconnue). */
  readonly resultats = signal<EtatChargement<readonly ServiceTrouve[]> | null>(null);

  readonly trouves = computed(() => {
    const etat = this.resultats();
    return etat !== null && etat.statut === 'pret' ? etat.donnees : AUCUN_SERVICE;
  });
  readonly visibles = computed(() => filtrerParMotCle(this.trouves(), this.motCle()));
  readonly messageErreur = computed(() => {
    const etat = this.resultats();
    return etat !== null && etat.statut === 'erreur' ? etat.message : '';
  });
  readonly messagePosition = computed(() => {
    const position = this.position();
    return position.statut === 'indisponible' ? messagePositionIndisponible(position.raison) : null;
  });
  readonly rayonSuperieur = computed((): RayonKm | null => RAYONS_KM.find((r) => r > this.rayon()) ?? null);
  readonly bilan = computed(() => {
    const total = this.trouves().length;
    const enTout = `${total} prestataire${total > 1 ? 's' : ''} dans un rayon de ${this.rayon()} km`;
    if (this.motCle().trim() === '') {
      return enTout;
    }
    const retenus = this.visibles().length;
    return `${enTout} · ${retenus} correspond${retenus > 1 ? 'ent' : ''} à « ${this.motCle().trim()} »`;
  });

  /** Recherches demandées ; `switchMap` abandonne la précédente : seule la plus récente s'affiche. */
  private readonly recherches = new Subject<CriteresRecherche>();
  private dernieresCriteres: CriteresRecherche | null = null;

  constructor() {
    this.recherches
      .pipe(
        switchMap((criteres) =>
          this.depot.rechercher(criteres).pipe(
            map((services) => etatPret(services)),
            catchError((erreur: unknown) =>
              of(etatErreur(messageErreurHttp(erreur, 'La recherche n’a pas abouti. Réessayez.'))),
            ),
            startWith(EN_CHARGEMENT),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((etat) => this.resultats.set(etat));
  }

  ngOnInit(): void {
    this.localiser();
  }

  localiser(): void {
    this.position.set({ statut: 'localisation' });
    this.geolocalisation
      .positionActuelle()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (coordonnees) => this.positionConnue(coordonnees, 'appareil'),
        error: (erreur: unknown) =>
          this.position.set({
            statut: 'indisponible',
            raison: erreur instanceof PositionIndisponible ? erreur.raison : 'indisponible',
          }),
      });
  }

  chercherAutourDAbidjan(): void {
    this.positionConnue(CENTRE_ABIDJAN, 'centre-abidjan');
  }

  choisirRayon(rayon: RayonKm): void {
    this.rayon.set(rayon);
    this.rechercher();
  }

  choisirCategorie(categorie: CategorieService | null): void {
    this.categorie.set(categorie);
    this.rechercher();
  }

  relancer(): void {
    if (this.dernieresCriteres !== null) {
      this.recherches.next(this.dernieresCriteres);
    }
  }

  faireUneDemande(service: ServiceTrouve): void {
    this.dialog
      .open<FormulaireDemandeComponent, DonneesFormulaireDemande, DemandeClient>(FormulaireDemandeComponent, {
        data: { service },
        width: '520px',
        maxWidth: 'calc(100vw - 32px)',
        autoFocus: 'first-tabbable',
        // La boîte injecte le port des demandes, lié par la route de l'espace client.
        injector: this.injector,
      })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((demande) => {
        if (demande !== undefined) {
          this.snackBar
            .open(`Demande envoyée à ${service.prestataireNom}`, 'Suivre', { duration: 6000 })
            .onAction()
            .subscribe(() => void this.router.navigate(['/client/demandes']));
        }
      });
  }

  parIdentifiant(_: number, service: ServiceTrouve): string {
    return service.id;
  }

  private positionConnue(coordonnees: Coordonnees, source: SourcePosition): void {
    this.position.set({ statut: 'connue', coordonnees, source });
    this.rechercher();
  }

  /** Lance la recherche avec les critères courants ; rien tant que la position n'est pas connue. */
  private rechercher(): void {
    const position = this.position();
    if (position.statut !== 'connue') {
      return;
    }
    this.dernieresCriteres = { position: position.coordonnees, rayonKm: this.rayon(), categorie: this.categorie() };
    this.recherches.next(this.dernieresCriteres);
  }
}
