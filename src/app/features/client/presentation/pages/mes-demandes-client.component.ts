import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { filter, switchMap, tap } from 'rxjs';
import { messageErreurHttp } from '../../../../core/http/message-erreur';
import { Confirmation } from '../../../../shared/confirmation/confirmation';
import { EN_CHARGEMENT, EtatChargement, etatErreur, etatPret } from '../../../../shared/etat/etat-chargement';
import { ouvrirRevue } from '../../../revue/presentation/ouvrir-revue';
import { DemandeClient } from '../../domain/models/demande-client.model';
import { DEMANDES_CLIENT_REPOSITORY } from '../../domain/repositories/client.repositories';
import { CarteDemandeClientComponent } from '../components/carte-demande-client.component';
import { SuiviDemandeComponent } from '../components/suivi-demande.component';

const AUCUNE_DEMANDE: readonly DemandeClient[] = [];

/**
 * Demandes du client : une carte par demande (statut coloré, frise du parcours), du plus récent au plus ancien, avec
 * l'annulation d'une demande encore ouverte (après confirmation), l'évaluation d'une demande terminée (revue en double
 * aveugle, #8) et, sur demande, le suivi des devis et du paiement.
 * Le serveur fait autorité : la carte affichée après une annulation est celle qu'il renvoie, et un refus pour conflit
 * (409 : le prestataire a répondu entre-temps) recharge la liste sans la masquer.
 */
@Component({
  selector: 'app-mes-demandes-client',
  standalone: true,
  imports: [
    // MatDialogModule fournit MatDialog dans l'injecteur de la page, enfant de celui de la route : la boîte d'évaluation
    // y trouve le port des revues lié par la route (le MatDialog racine ne le trouverait pas, #5).
    NgFor, NgIf, RouterLink, MatButtonModule, MatDialogModule, MatIconModule, MatProgressSpinnerModule, MatSnackBarModule,
    CarteDemandeClientComponent, SuiviDemandeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="md">
      <header class="md__entete">
        <div>
          <h1 class="md__titre">Mes demandes</h1>
          <p class="md__sous-titre">Suivez vos demandes, leurs devis et vos paiements</p>
        </div>
        <a mat-flat-button routerLink="/client/recherche" class="k-btn-primary md__nouvelle">
          <mat-icon aria-hidden="true">add</mat-icon>
          Nouvelle demande
        </a>
      </header>

      <div *ngIf="etat().statut === 'chargement'" class="md__attente" role="status">
        <mat-spinner diameter="40"></mat-spinner>
        <span>Chargement de vos demandes…</span>
      </div>

      <div *ngIf="etat().statut === 'erreur'" class="md__erreur" role="alert">
        <mat-icon aria-hidden="true">cloud_off</mat-icon>
        <p>{{ messageErreur() }}</p>
        <button mat-stroked-button type="button" class="md__reessayer" (click)="charger()">Réessayer</button>
      </div>

      <ng-container *ngIf="etat().statut === 'pret'">
        <div *ngIf="demandes().length === 0" class="md__vide">
          <div class="md__vide-icone" aria-hidden="true"><mat-icon>inbox</mat-icon></div>
          <p class="md__vide-titre">Aucune demande pour l’instant</p>
          <p class="md__vide-texte">Trouvez un prestataire près de chez vous et envoyez-lui votre demande.</p>
          <a mat-flat-button routerLink="/client/recherche" class="k-btn-primary">
            <mat-icon aria-hidden="true">search</mat-icon>
            Trouver un prestataire
          </a>
        </div>

        <ul *ngIf="demandes().length > 0" class="md__liste">
          <li *ngFor="let d of demandes(); trackBy: parIdentifiant">
            <app-carte-demande-client
              [demande]="d"
              [ouverte]="ouvertes().has(d.id)"
              [annulationEnCours]="annulations().has(d.id)"
              (basculer)="basculer($event)"
              (annuler)="annuler($event)"
              (evaluer)="evaluer($event)"
            >
              <app-suivi-demande *ngIf="ouvertes().has(d.id)" [demande]="d"></app-suivi-demande>
            </app-carte-demande-client>
          </li>
        </ul>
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
    .md { max-width: 1200px; margin: 0 auto; }
    .md__entete {
      display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px 16px;
      margin-bottom: 20px;
    }
    .md__titre {
      font-family: var(--fd); font-size: 22px; font-weight: 700; letter-spacing: -0.03em;
      color: var(--k-text-strong); margin: 0 0 4px;
    }
    .md__sous-titre { font-size: 14px; color: var(--k-text-2); margin: 0; }
    .md__nouvelle mat-icon { font-size: 18px; width: 18px; height: 18px; }

    .md__attente {
      display: flex; flex-direction: column; align-items: center; gap: 12px;
      padding: 64px 16px; color: var(--k-text-2); font-size: 14px;
    }
    .md__erreur {
      display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center;
      padding: 48px 16px;
      background: var(--k-danger-bg);
      border: 1px solid var(--k-danger-border);
      border-radius: 18px;
      color: var(--k-danger-strong);
    }
    .md__erreur p { margin: 0; font-size: 14px; }
    /* Libellés de boutons Material lisibles (AA) : la couleur primaire brute ne l'est pas en clair (#32). */
    .md__reessayer {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }

    .md__vide { display: flex; flex-direction: column; align-items: center; padding: 64px 16px; text-align: center; }
    .md__vide-icone {
      width: 80px; height: 80px; border-radius: 24px; margin-bottom: 20px;
      display: flex; align-items: center; justify-content: center;
      background: var(--k-fill);
    }
    .md__vide-icone mat-icon { font-size: 36px; width: 36px; height: 36px; color: var(--k-text-2); }
    .md__vide-titre { font-family: var(--fd); font-size: 18px; font-weight: 700; color: var(--k-text-strong); margin: 0 0 8px; }
    .md__vide-texte { font-size: 14px; color: var(--k-text-2); margin: 0 0 20px; }

    .md__liste { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 14px; }

    @media (min-width: 768px) {
      :host { padding: 32px 40px; }
      .md__titre { font-size: 24px; }
    }
  `],
})
export class MesDemandesClientComponent implements OnInit {
  private readonly depot = inject(DEMANDES_CLIENT_REPOSITORY);
  private readonly confirmation = inject(Confirmation);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly etat = signal<EtatChargement<readonly DemandeClient[]>>(EN_CHARGEMENT);
  /** Demandes dont le suivi est déplié. */
  readonly ouvertes = signal<ReadonlySet<string>>(new Set());
  /** Demandes dont l'annulation attend la réponse du serveur. */
  readonly annulations = signal<ReadonlySet<string>>(new Set());

  readonly demandes = computed(() => {
    const etat = this.etat();
    return etat.statut === 'pret' ? etat.donnees : AUCUNE_DEMANDE;
  });
  readonly messageErreur = computed(() => {
    const etat = this.etat();
    return etat.statut === 'erreur' ? etat.message : '';
  });

  ngOnInit(): void {
    this.charger();
  }

  /** Charge la liste ; en mode silencieux (après un refus du serveur), la liste affichée reste visible pendant l'appel. */
  charger(options: { silencieux: boolean } = { silencieux: false }): void {
    if (!options.silencieux) {
      this.etat.set(EN_CHARGEMENT);
    }
    this.depot
      .mesDemandes()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (demandes) => this.etat.set(etatPret(demandes)),
        error: (erreur: unknown) => {
          if (!options.silencieux) {
            this.etat.set(etatErreur(messageErreurHttp(erreur, 'Impossible de charger vos demandes.')));
          }
        },
      });
  }

  basculer(demande: DemandeClient): void {
    this.ouvertes.update((ouvertes) => basculerDans(ouvertes, demande.id));
  }

  annuler(demande: DemandeClient): void {
    if (this.annulations().has(demande.id)) {
      return;
    }
    this.confirmation
      .demander({
        titre: 'Annuler cette demande ?',
        message: `« ${demande.titre} » sera annulée définitivement.`,
        consequences: demande.prestataireId === null ? [] : ['Le prestataire sera prévenu de l’annulation.'],
        confirmer: 'Annuler la demande',
        ton: 'danger',
      })
      .pipe(
        filter((confirme) => confirme),
        tap(() => this.annulations.update((enCours) => avec(enCours, demande.id))),
        switchMap(() => this.depot.annuler(demande.id)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (enregistree) => {
          this.annulations.update((enCours) => sans(enCours, demande.id));
          // La réponse de PUT /demandes/{id}/statut n'a pas d'horodatages (backend) : la date d'envoi, immuable, est
          // reprise de la version affichée, et la liste est relue pour obtenir la date réelle de l'annulation.
          this.remplacer({ ...enregistree, createdAt: enregistree.createdAt ?? demande.createdAt });
          if (enregistree.createdAt === null || enregistree.updatedAt === null) {
            this.charger({ silencieux: true });
          }
          this.snackBar.open('Demande annulée', 'OK', { duration: 3000 });
        },
        error: (erreur: unknown) => {
          this.annulations.update((enCours) => sans(enCours, demande.id));
          this.snackBar.open(messageErreurHttp(erreur, 'L’annulation n’a pas abouti. Réessayez.'), 'OK', { duration: 4000 });
          if (erreur instanceof HttpErrorResponse && erreur.status === 409) {
            this.charger({ silencieux: true });
          }
        },
      });
  }

  /** Évaluation d'une demande terminée : la boîte lit l'état de la revue sur le serveur. */
  evaluer(demande: DemandeClient): void {
    ouvrirRevue(this.dialog, { id: demande.id, titre: demande.titre, clientNom: null, prestataireNom: demande.prestataireNom });
  }

  parIdentifiant(_: number, demande: DemandeClient): string {
    return demande.id;
  }

  private remplacer(enregistree: DemandeClient): void {
    this.etat.update((etat) =>
      etat.statut === 'pret' ? etatPret(etat.donnees.map((d) => (d.id === enregistree.id ? enregistree : d))) : etat,
    );
  }
}

function avec(ensemble: ReadonlySet<string>, id: string): ReadonlySet<string> {
  return new Set(ensemble).add(id);
}

function sans(ensemble: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const suivant = new Set(ensemble);
  suivant.delete(id);
  return suivant;
}

function basculerDans(ensemble: ReadonlySet<string>, id: string): ReadonlySet<string> {
  return ensemble.has(id) ? sans(ensemble, id) : avec(ensemble, id);
}
