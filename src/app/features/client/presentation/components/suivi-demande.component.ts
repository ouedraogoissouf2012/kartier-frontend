import { ChangeDetectionStrategy, Component, DestroyRef, Input, OnInit, computed, inject, signal } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Observable, filter, switchMap, tap } from 'rxjs';
import { messageErreurHttp } from '../../../../core/http/message-erreur';
import { HORLOGE } from '../../../../core/temps/horloge';
import { Confirmation } from '../../../../shared/confirmation/confirmation';
import { EN_CHARGEMENT, EtatChargement, etatErreur, etatPret } from '../../../../shared/etat/etat-chargement';
import { formaterFcfa } from '../../../../shared/format/montant-fcfa';
import { DemandeClient } from '../../domain/models/demande-client.model';
import { Devis } from '../../domain/models/devis.model';
import { EvenementSuivi, journalSuivi } from '../../domain/models/journal-suivi.model';
import { Sequestre } from '../../domain/models/sequestre.model';
import { DEVIS_REPOSITORY, SEQUESTRE_REPOSITORY } from '../../domain/repositories/client.repositories';
import { CarteSequestreComponent } from './carte-sequestre.component';
import { JournalSuiviComponent } from './journal-suivi.component';
import { ActionDevisEnCours, ListeDevisComponent } from './liste-devis.component';

const AUCUN_DEVIS: readonly Devis[] = [];

/**
 * Suivi d'une demande dépliée : ses devis (accepter, refuser), son paiement sécurisé (séquestre : consulter, libérer)
 * et son historique daté. Conteneur : il charge ses données à l'ouverture et fait les actions du client, chacune après
 * confirmation. Le serveur fait autorité : l'état affiché après une action est celui qu'il renvoie, et un refus pour
 * conflit (409, état changé entre-temps) recharge les données sans les masquer.
 */
@Component({
  selector: 'app-suivi-demande',
  standalone: true,
  imports: [NgIf, MatButtonModule, MatProgressSpinnerModule, MatSnackBarModule, ListeDevisComponent, CarteSequestreComponent, JournalSuiviComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sd">
      <section class="sd__bloc" [attr.aria-labelledby]="'sd-devis-' + demandeCourante().id">
        <h3 class="sd__titre" [id]="'sd-devis-' + demandeCourante().id">Devis</h3>
        <div *ngIf="devis().statut === 'chargement'" class="sd__attente" role="status">
          <mat-spinner diameter="22"></mat-spinner><span>Chargement des devis…</span>
        </div>
        <div *ngIf="devis().statut === 'erreur'" class="sd__erreur" role="alert">
          <p>{{ messageErreurDevis() }}</p>
          <button mat-stroked-button type="button" class="sd__reessayer sd__reessayer-devis" (click)="chargerDevis()">Réessayer</button>
        </div>
        <ng-container *ngIf="devis().statut === 'pret'">
          <p *ngIf="listeDevis().length === 0" class="sd__vide">
            Aucun devis pour l’instant. Le prestataire chiffrera votre demande ici.
          </p>
          <app-liste-devis
            *ngIf="listeDevis().length > 0"
            [devis]="listeDevis()"
            [statutDemande]="demandeCourante().statut"
            [maintenant]="maintenant()"
            [enCours]="actionDevis()"
            (accepter)="accepter($event)"
            (refuser)="refuser($event)"
          ></app-liste-devis>
        </ng-container>
      </section>

      <section class="sd__bloc" [attr.aria-labelledby]="'sd-paiement-' + demandeCourante().id">
        <h3 class="sd__titre" [id]="'sd-paiement-' + demandeCourante().id">Paiement sécurisé</h3>
        <div *ngIf="sequestre().statut === 'chargement'" class="sd__attente" role="status">
          <mat-spinner diameter="22"></mat-spinner><span>Chargement du paiement…</span>
        </div>
        <div *ngIf="sequestre().statut === 'erreur'" class="sd__erreur" role="alert">
          <p>{{ messageErreurSequestre() }}</p>
          <button mat-stroked-button type="button" class="sd__reessayer sd__reessayer-sequestre" (click)="chargerSequestre()">Réessayer</button>
        </div>
        <p *ngIf="sequestreAbsent()" class="sd__vide">
          Aucun paiement n’est attendu tant que vous n’avez pas accepté de devis.
        </p>
        <app-carte-sequestre
          *ngIf="donneesSequestre() as s"
          [sequestre]="s"
          [statutDemande]="demandeCourante().statut"
          [liberationEnCours]="liberation()"
          (liberer)="liberer($event)"
        ></app-carte-sequestre>
      </section>

      <section *ngIf="journal() as evenements" class="sd__bloc" [attr.aria-labelledby]="'sd-journal-' + demandeCourante().id">
        <h3 class="sd__titre" [id]="'sd-journal-' + demandeCourante().id">Historique</h3>
        <app-journal-suivi [evenements]="evenements"></app-journal-suivi>
        <p *ngIf="demandeCourante().statut === 'TERMINEE'" class="sd__note">
          La date d’acceptation de la demande n’est pas encore conservée par Kartier.
        </p>
      </section>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .sd { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; }
    .sd__bloc { min-width: 0; display: flex; flex-direction: column; gap: 10px; }
    .sd__titre {
      margin: 0; font-family: var(--fd, sans-serif); font-size: 14px; font-weight: 700;
      letter-spacing: 0.02em; color: var(--k-text-strong);
    }
    .sd__attente { display: flex; align-items: center; gap: 10px; font-size: 13px; color: var(--k-text-2); }
    .sd__erreur { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; font-size: 13px; color: var(--k-danger-strong); }
    .sd__erreur p { margin: 0; flex: 1 1 200px; }
    .sd__reessayer {
      --mdc-outlined-button-label-text-color: var(--k-danger-strong);
      --mdc-outlined-button-outline-color: var(--k-danger-border);
    }
    .sd__vide, .sd__note { margin: 0; font-size: 13px; line-height: 1.5; color: var(--k-text-2); }

    @media (min-width: 900px) {
      .sd { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
      .sd__bloc:last-child:nth-child(3) { grid-column: 1 / -1; }
    }
  `],
})
export class SuiviDemandeComponent implements OnInit {
  private readonly devisDepot = inject(DEVIS_REPOSITORY);
  private readonly sequestreDepot = inject(SEQUESTRE_REPOSITORY);
  private readonly confirmation = inject(Confirmation);
  private readonly snackBar = inject(MatSnackBar);
  private readonly horloge = inject(HORLOGE);
  private readonly destroyRef = inject(DestroyRef);

  private readonly demandeRecue = signal<DemandeClient | null>(null);

  /** Demande suivie (la page la remplace par la version du serveur après une annulation). */
  @Input({ required: true })
  set demande(demande: DemandeClient) {
    this.demandeRecue.set(demande);
  }

  /** La demande suivie ; l'entrée est obligatoire, posée par Angular avant le premier rendu. */
  readonly demandeCourante = computed((): DemandeClient => {
    const demande = this.demandeRecue();
    if (demande === null) {
      throw new Error('SuiviDemandeComponent : entrée « demande » manquante.');
    }
    return demande;
  });

  readonly devis = signal<EtatChargement<readonly Devis[]>>(EN_CHARGEMENT);
  readonly sequestre = signal<EtatChargement<Sequestre | null>>(EN_CHARGEMENT);
  readonly actionDevis = signal<ActionDevisEnCours | null>(null);
  readonly liberation = signal(false);
  /** Instant de référence pour l'expiration des devis, relu à chaque chargement. */
  readonly maintenant = signal<Date>(this.horloge());

  readonly listeDevis = computed(() => {
    const etat = this.devis();
    return etat.statut === 'pret' ? etat.donnees : AUCUN_DEVIS;
  });
  readonly donneesSequestre = computed(() => {
    const etat = this.sequestre();
    return etat.statut === 'pret' ? etat.donnees : null;
  });
  readonly sequestreAbsent = computed(() => {
    const etat = this.sequestre();
    return etat.statut === 'pret' && etat.donnees === null;
  });
  readonly messageErreurDevis = computed(() => messageDe(this.devis()));
  readonly messageErreurSequestre = computed(() => messageDe(this.sequestre()));
  /** Historique daté, quand les devis et le paiement sont connus (sinon il serait incomplet sans le dire). */
  readonly journal = computed((): readonly EvenementSuivi[] | null => {
    const devis = this.devis();
    const sequestre = this.sequestre();
    if (devis.statut !== 'pret' || sequestre.statut !== 'pret') {
      return null;
    }
    return journalSuivi(this.demandeCourante(), devis.donnees, sequestre.donnees);
  });

  ngOnInit(): void {
    this.chargerDevis();
    this.chargerSequestre();
  }

  /** Charge les devis ; en mode silencieux (après un refus du serveur), la liste affichée reste visible pendant l'appel. */
  chargerDevis(options: { silencieux: boolean } = { silencieux: false }): void {
    if (!options.silencieux) {
      this.devis.set(EN_CHARGEMENT);
    }
    this.devisDepot
      .devisDe(this.demandeCourante().id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (devis) => {
          this.maintenant.set(this.horloge());
          this.devis.set(etatPret(devis));
        },
        error: (erreur: unknown) => {
          if (!options.silencieux) {
            this.devis.set(etatErreur(messageErreurHttp(erreur, 'Impossible de charger les devis.')));
          }
        },
      });
  }

  chargerSequestre(options: { silencieux: boolean } = { silencieux: false }): void {
    if (!options.silencieux) {
      this.sequestre.set(EN_CHARGEMENT);
    }
    this.sequestreDepot
      .sequestreDe(this.demandeCourante().id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (sequestre) => this.sequestre.set(etatPret(sequestre)),
        error: (erreur: unknown) => {
          if (!options.silencieux) {
            this.sequestre.set(etatErreur(messageErreurHttp(erreur, 'Impossible de charger le paiement.')));
          }
        },
      });
  }

  accepter(devis: Devis): void {
    const montant = formaterFcfa(devis.montantXof);
    this.decider(devis, 'accepter', {
      titre: 'Accepter ce devis ?',
      message: `Vous acceptez de payer ${montant} pour cette demande.`,
      consequences: [
        'Le montant est figé : il ne pourra plus changer.',
        'Kartier attendra votre paiement et le conservera jusqu’à la fin de la prestation.',
        'Le prestataire ne pourra plus proposer d’autre devis pour cette demande.',
      ],
      confirmer: 'Accepter le devis',
      ton: 'principal',
    }, () => this.devisDepot.accepter(devis.id), {
      succes: 'Devis accepté : Kartier attend votre paiement.',
      echec: 'Le devis n’a pas pu être accepté. Réessayez.',
      // L'acceptation ouvre le séquestre : on le relit.
      apres: () => this.chargerSequestre(),
    });
  }

  refuser(devis: Devis): void {
    this.decider(devis, 'refuser', {
      titre: 'Refuser ce devis ?',
      message: `Le devis de ${formaterFcfa(devis.montantXof)} sera refusé définitivement.`,
      consequences: ['Le prestataire sera prévenu et pourra vous proposer un autre devis.'],
      confirmer: 'Refuser le devis',
      ton: 'danger',
    }, () => this.devisDepot.refuser(devis.id), {
      succes: 'Devis refusé.',
      echec: 'Le devis n’a pas pu être refusé. Réessayez.',
      apres: () => undefined,
    });
  }

  liberer(sequestre: Sequestre): void {
    if (this.liberation()) {
      return;
    }
    const demande = this.demandeCourante();
    const beneficiaire = demande.prestataireNom ?? 'au prestataire';
    this.confirmation
      .demander({
        titre: 'Libérer les fonds ?',
        message: `${formaterFcfa(sequestre.montantXof)} seront versés à ${beneficiaire}.`,
        consequences: [
          'Confirmez seulement si la prestation est terminée et vous convient.',
          'C’est définitif : un litige ouvert ensuite ne pourra plus déplacer ces fonds.',
        ],
        confirmer: 'Libérer les fonds',
        ton: 'principal',
      })
      .pipe(
        filter((confirme) => confirme),
        tap(() => this.liberation.set(true)),
        switchMap(() => this.sequestreDepot.liberer(demande.id)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (libere) => {
          this.liberation.set(false);
          this.sequestre.set(etatPret(libere));
          this.informer('Fonds libérés : le prestataire va être payé.');
        },
        error: (erreur: unknown) => {
          this.liberation.set(false);
          this.informer(messageErreurHttp(erreur, 'Les fonds n’ont pas pu être libérés. Réessayez.'));
          if (estConflit(erreur)) {
            this.chargerSequestre({ silencieux: true });
          }
        },
      });
  }

  private decider(
    devis: Devis,
    action: ActionDevisEnCours['action'],
    demandeConfirmation: Parameters<Confirmation['demander']>[0],
    appel: () => Observable<Devis>,
    messages: { succes: string; echec: string; apres: () => void },
  ): void {
    if (this.actionDevis() !== null) {
      return;
    }
    this.confirmation
      .demander(demandeConfirmation)
      .pipe(
        filter((confirme) => confirme),
        tap(() => this.actionDevis.set({ devisId: devis.id, action })),
        switchMap(appel),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (enregistre) => {
          this.actionDevis.set(null);
          this.remplacerDevis(enregistre);
          this.informer(messages.succes);
          messages.apres();
        },
        error: (erreur: unknown) => {
          this.actionDevis.set(null);
          this.informer(messageErreurHttp(erreur, messages.echec));
          if (estConflit(erreur)) {
            this.chargerDevis({ silencieux: true });
            this.chargerSequestre({ silencieux: true });
          }
        },
      });
  }

  private remplacerDevis(enregistre: Devis): void {
    this.devis.update((etat) =>
      etat.statut === 'pret' ? etatPret(etat.donnees.map((d) => (d.id === enregistre.id ? enregistre : d))) : etat,
    );
  }

  private informer(message: string): void {
    this.snackBar.open(message, 'OK', { duration: 4000 });
  }
}

function estConflit(erreur: unknown): boolean {
  return erreur instanceof HttpErrorResponse && erreur.status === 409;
}

function messageDe<T>(etat: EtatChargement<T>): string {
  return etat.statut === 'erreur' ? etat.message : '';
}
