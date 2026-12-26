import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject } from 'rxjs';
import { NatureEchecNotifications, enEchecNotifications } from '../domain/models/echec-notifications.model';
import { NotificationRecue, marqueeLue, nombreNonLues } from '../domain/models/notification-recue.model';
import { NOTIFICATIONS_REPOSITORY } from '../domain/repositories/notifications.repositories';
import { CompteurNotifications } from './compteur-notifications';
import { ResultatAction } from './libelles-notifications';

/**
 * Opération en cours sur une boîte déjà affichée. Une seule à la fois : une actualisation qui répondrait après un
 * marquage réafficherait des notifications déjà lues.
 */
export type OperationBoite = 'aucune' | 'actualisation' | 'marquage';

/** La boîte affichée : en lecture, en échec (avec sa nature), ou chargée (éventuellement vide), dans l'ordre du serveur. */
export type EtatBoite =
  | { readonly statut: 'chargement' }
  | { readonly statut: 'echec'; readonly nature: NatureEchecNotifications }
  | { readonly statut: 'chargee'; readonly notifications: readonly NotificationRecue[]; readonly operation: OperationBoite };

const CHARGEMENT: EtatBoite = { statut: 'chargement' };

/**
 * Boîte de réception affichée par la page des notifications (équivalent du `NotificationsCubit` du client mobile).
 *
 * Le serveur fait autorité : après chaque lecture réussie de la boîte et après un marquage, la pastille du menu
 * (`CompteurNotifications` de la coque) est relue, pour que le menu et la page disent la même chose.
 *
 * Fourni par la page (une instance par visite) : la quitter abandonne les appels en cours, sans rien changer ensuite.
 */
@Injectable()
export class SuiviNotifications {
  private readonly depot = inject(NOTIFICATIONS_REPOSITORY);
  private readonly compteur = inject(CompteurNotifications);
  private readonly destroyRef = inject(DestroyRef);

  private readonly etatCourant = signal<EtatBoite>(CHARGEMENT);
  private readonly annonces = new Subject<ResultatAction>();
  private demarre = false;

  readonly etat = this.etatCourant.asReadonly();
  /** Issue de chaque action demandée par l'utilisateur (actualiser, tout marquer comme lu), pour que la page l'annonce. */
  readonly resultats: Observable<ResultatAction> = this.annonces.asObservable();

  /** Premier chargement, ou nouvel essai après un échec. Sans effet pendant un chargement et une fois la boîte affichée. */
  charger(): void {
    if (this.demarre && this.etatCourant().statut !== 'echec') {
      return;
    }
    this.demarre = true;
    this.etatCourant.set(CHARGEMENT);
    this.lireBoite().subscribe({
      next: (notifications) => this.afficher(notifications),
      error: (erreur: unknown) => this.etatCourant.set({ statut: 'echec', nature: enEchecNotifications(erreur).nature }),
    });
  }

  /** Relit la boîte sans la masquer : en cas d'échec, la liste affichée reste et l'échec est annoncé. */
  actualiser(): void {
    const courant = this.etatCourant();
    if (courant.statut !== 'chargee' || courant.operation !== 'aucune') {
      return;
    }
    this.etatCourant.set({ ...courant, operation: 'actualisation' });
    this.lireBoite().subscribe({
      next: (notifications) => {
        this.afficher(notifications);
        this.annonces.next({ action: 'actualisation', issue: 'reussie' });
      },
      error: (erreur: unknown) => {
        this.etatCourant.set({ ...courant, operation: 'aucune' });
        this.annonces.next({ action: 'actualisation', issue: 'echouee', nature: enEchecNotifications(erreur).nature });
      },
    });
  }

  /**
   * Marque toutes les notifications comme lues sur le serveur, puis dans la liste affichée. Le serveur marque aussi
   * celles arrivées depuis la dernière lecture (backend : pas de marquage individuel, #76) : la boîte est donc relue
   * aussitôt, sans bruit, pour qu'aucune n'échappe à l'utilisateur. En cas d'échec, rien n'est marqué.
   */
  toutMarquerLu(): void {
    const courant = this.etatCourant();
    if (courant.statut !== 'chargee' || courant.operation !== 'aucune' || nombreNonLues(courant.notifications) === 0) {
      return;
    }
    this.etatCourant.set({ ...courant, operation: 'marquage' });
    this.depot
      .marquerToutesLues()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          const marquees = courant.notifications.map(marqueeLue);
          this.etatCourant.set({ statut: 'chargee', notifications: marquees, operation: 'actualisation' });
          this.compteur.actualiser();
          this.annonces.next({ action: 'marquage', issue: 'reussie' });
          this.lireBoite().subscribe({
            next: (notifications) => this.afficher(notifications),
            error: () => this.etatCourant.set({ statut: 'chargee', notifications: marquees, operation: 'aucune' }),
          });
        },
        error: (erreur: unknown) => {
          this.etatCourant.set({ ...courant, operation: 'aucune' });
          this.annonces.next({ action: 'marquage', issue: 'echouee', nature: enEchecNotifications(erreur).nature });
        },
      });
  }

  private lireBoite(): Observable<readonly NotificationRecue[]> {
    return this.depot.boite().pipe(takeUntilDestroyed(this.destroyRef));
  }

  private afficher(notifications: readonly NotificationRecue[]): void {
    this.etatCourant.set({ statut: 'chargee', notifications, operation: 'aucune' });
    this.compteur.actualiser();
  }
}
