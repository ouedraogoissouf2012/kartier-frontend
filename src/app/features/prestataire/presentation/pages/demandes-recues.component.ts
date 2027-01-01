import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { messageErreurHttp } from '../../../../core/http/message-erreur';
import { EN_CHARGEMENT, EtatChargement, etatErreur, etatPret } from '../../../../shared/etat/etat-chargement';
import { ouvrirRevue } from '../../../revue/presentation/ouvrir-revue';
import {
  DemandeRecue,
  FiltreStatut,
  StatutCible,
  compterParStatut,
  filtrerParStatut,
  libelleFiltre,
  messageApresTransition,
} from '../../domain/models/demande-recue.model';
import { DEMANDES_RECUES_REPOSITORY } from '../../domain/repositories/prestataire.repositories';
import { FiltreStatutComponent } from '../components/filtre-statut.component';
import { ActionDemande, TableauDemandesComponent } from '../components/tableau-demandes.component';

const AUCUNE_DEMANDE: readonly DemandeRecue[] = [];

/**
 * Demandes reçues par le prestataire : tableau filtrable par statut, avec les actions rapides que permet la machine
 * d'états et l'évaluation d'une demande terminée (revue en double aveugle, #8). Le serveur fait autorité : la ligne affichée après une action est celle qu'il renvoie, et un refus (409,
 * demande modifiée entre-temps, par exemple annulée par le client) recharge la liste.
 */
@Component({
  selector: 'app-demandes-recues',
  standalone: true,
  imports: [
    // MatDialogModule fournit MatDialog dans l'injecteur de la page, enfant de celui de la route : la boîte d'évaluation
    // y trouve le port des revues lié par la route (le MatDialog racine ne le trouverait pas, #5).
    NgIf, MatButtonModule, MatDialogModule, MatIconModule, MatProgressSpinnerModule, MatSnackBarModule,
    FiltreStatutComponent, TableauDemandesComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="dr">
      <header class="dr__entete">
        <h1 class="dr__titre">Demandes reçues</h1>
        <p class="dr__sous-titre">Acceptez, refusez ou clôturez les demandes de vos clients</p>
      </header>

      <div *ngIf="etat().statut === 'chargement'" class="dr__attente" role="status">
        <mat-spinner diameter="40"></mat-spinner>
        <span>Chargement des demandes…</span>
      </div>

      <div *ngIf="etat().statut === 'erreur'" class="dr__erreur" role="alert">
        <mat-icon aria-hidden="true">cloud_off</mat-icon>
        <p>{{ messageErreur() }}</p>
        <button mat-stroked-button type="button" class="dr__reessayer" (click)="charger()">Réessayer</button>
      </div>

      <ng-container *ngIf="etat().statut === 'pret'">
        <div *ngIf="demandes().length === 0; else liste" class="dr__vide">
          <div class="dr__vide-icone" aria-hidden="true"><mat-icon>inbox</mat-icon></div>
          <p class="dr__vide-titre">Aucune demande reçue</p>
          <p class="dr__vide-texte">Les demandes de vos clients apparaîtront ici.</p>
        </div>

        <ng-template #liste>
          <app-filtre-statut
            class="dr__filtre"
            [compte]="compte()"
            [selection]="filtre()"
            (selectionChange)="filtre.set($event)"
          ></app-filtre-statut>

          <app-tableau-demandes
            *ngIf="visibles().length > 0; else aucune"
            [demandes]="visibles()"
            [actionsEnCours]="actionsEnCours()"
            (action)="executer($event)"
            (evaluer)="evaluer($event)"
          ></app-tableau-demandes>

          <ng-template #aucune>
            <div class="dr__aucune">
              <p>Aucune demande « {{ libelleFiltreActif() }} ».</p>
              <button mat-button type="button" class="dr__voir-toutes" (click)="filtre.set('TOUTES')">
                Voir toutes les demandes
              </button>
            </div>
          </ng-template>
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

    .dr { max-width: 1200px; margin: 0 auto; }
    .dr__entete { margin-bottom: 20px; }
    .dr__titre {
      font-family: var(--fd);
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: var(--k-text-strong);
      margin: 0 0 4px;
    }
    .dr__sous-titre { font-size: 14px; color: var(--k-text-2); margin: 0; }
    .dr__filtre { margin-bottom: 16px; }

    .dr__attente {
      display: flex; flex-direction: column; align-items: center; gap: 12px;
      padding: 64px 16px; color: var(--k-text-2); font-size: 14px;
    }
    .dr__erreur {
      display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center;
      padding: 48px 16px;
      background: var(--k-danger-bg);
      border: 1px solid var(--k-danger-border);
      border-radius: 18px;
      color: var(--k-danger-strong);
    }
    .dr__erreur p { margin: 0; font-size: 14px; }
    /* Libellés de boutons Material lisibles (AA) : la couleur primaire brute ne l'est pas en clair (#32). */
    .dr__reessayer {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }
    .dr__voir-toutes { --mdc-text-button-label-text-color: var(--k-on-primary-tint-2); }

    .dr__vide { display: flex; flex-direction: column; align-items: center; padding: 64px 16px; text-align: center; }
    .dr__vide-icone {
      width: 80px; height: 80px; border-radius: 24px; margin-bottom: 20px;
      display: flex; align-items: center; justify-content: center;
      background: var(--k-fill);
    }
    .dr__vide-icone mat-icon { font-size: 36px; width: 36px; height: 36px; color: var(--k-text-2); }
    .dr__vide-titre {
      font-family: var(--fd); font-size: 18px; font-weight: 700; color: var(--k-text-strong); margin: 0 0 8px;
    }
    .dr__vide-texte { font-size: 14px; color: var(--k-text-2); margin: 0; }

    .dr__aucune {
      display: flex; flex-direction: column; align-items: center; gap: 8px;
      padding: 40px 16px; text-align: center; color: var(--k-text-2); font-size: 14px;
    }
    .dr__aucune p { margin: 0; }

    @media (min-width: 768px) {
      :host { padding: 32px 40px; }
      .dr__titre { font-size: 24px; }
    }
  `],
})
export class DemandesRecuesComponent implements OnInit {
  private readonly depot = inject(DEMANDES_RECUES_REPOSITORY);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly etat = signal<EtatChargement<readonly DemandeRecue[]>>(EN_CHARGEMENT);
  readonly filtre = signal<FiltreStatut>('TOUTES');
  /** Demandes dont un changement de statut attend la réponse du serveur, avec le statut visé. */
  readonly actionsEnCours = signal<ReadonlyMap<string, StatutCible>>(new Map());

  readonly demandes = computed(() => {
    const etat = this.etat();
    return etat.statut === 'pret' ? etat.donnees : AUCUNE_DEMANDE;
  });
  readonly compte = computed(() => compterParStatut(this.demandes()));
  readonly visibles = computed(() => filtrerParStatut(this.demandes(), this.filtre()));
  readonly libelleFiltreActif = computed(() => libelleFiltre(this.filtre()));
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
      .lister()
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

  executer({ demande, cible }: ActionDemande): void {
    if (this.actionsEnCours().has(demande.id)) {
      return;
    }
    this.marquerEnCours(demande.id, cible);
    this.depot
      .changerStatut(demande.id, cible)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (enregistree) => {
          this.liberer(demande.id);
          this.remplacer(enregistree);
          this.informer(messageApresTransition(cible));
        },
        error: (erreur: unknown) => {
          this.liberer(demande.id);
          this.informer(messageErreurHttp(erreur, "L'action n'a pas abouti. Réessayez."));
          if (erreur instanceof HttpErrorResponse && erreur.status === 409) {
            this.charger({ silencieux: true });
          }
        },
      });
  }

  /** Évaluation d'une demande terminée : la boîte lit l'état de la revue sur le serveur. */
  evaluer(demande: DemandeRecue): void {
    ouvrirRevue(this.dialog, {
      id: demande.id,
      titre: demande.titre,
      clientNom: demande.clientNom,
      prestataireNom: demande.prestataireNom,
    });
  }

  private remplacer(enregistree: DemandeRecue): void {
    this.etat.update((etat) =>
      etat.statut === 'pret'
        ? etatPret(etat.donnees.map((d) => (d.id === enregistree.id ? enregistree : d)))
        : etat,
    );
  }

  private marquerEnCours(demandeId: string, cible: StatutCible): void {
    this.actionsEnCours.update((enCours) => new Map(enCours).set(demandeId, cible));
  }

  private liberer(demandeId: string): void {
    this.actionsEnCours.update((enCours) => {
      const suivant = new Map(enCours);
      suivant.delete(demandeId);
      return suivant;
    });
  }

  private informer(message: string): void {
    this.snackBar.open(message, 'OK', { duration: 3000 });
  }
}
