import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, catchError, map, of } from 'rxjs';
import { EchecRevue, enEchecRevue } from '../domain/models/echec-revue.model';
import { RevueDemande, peutNoter } from '../domain/models/revue-demande.model';
import { SaisieRevue } from '../domain/models/saisie-revue.model';
import { REVUES_DEMANDES_REPOSITORY } from '../domain/repositories/revue.repositories';

/** Pourquoi la revue n'a pas pu être lue, du point de vue de l'écran. */
export type CauseEchecLecture = 'HORS_LIGNE' | 'INTROUVABLE' | 'INCONNUE';

/** La revue affichée : en lecture, en échec, ou telle que le serveur l'a rendue (éventuellement pendant un envoi). */
export type EtatRevue =
  | { readonly statut: 'chargement' }
  | { readonly statut: 'echec'; readonly cause: CauseEchecLecture }
  | { readonly statut: 'chargee'; readonly revue: RevueDemande; readonly envoiEnCours: boolean };

/** Pourquoi une note n'a pas été envoyée, quand le serveur ne l'a pas refusée en l'état de la revue. */
export type CauseEchecNotation = 'HORS_LIGNE' | 'SAISIE_REFUSEE' | 'INACCESSIBLE' | 'INCONNUE';

/**
 * Issue de la dernière note demandée, pour que l'écran l'annonce :
 * - `enregistree` : la revue affichée est celle que le serveur a rendue ;
 * - `refusee` : le serveur refuse la note en l'état de la revue (409 : déjà notée, délai écoulé…) ; la revue a été
 *   relue, et `motif` est l'explication qu'il destine à l'utilisateur, s'il en a donné une ;
 * - `echouee` : rien n'a été enregistré ; la revue affichée et la saisie restent, un nouvel essai est possible.
 */
export type ResultatNotation =
  | { readonly issue: 'enregistree' }
  | { readonly issue: 'refusee'; readonly motif: string | null }
  | { readonly issue: 'echouee'; readonly cause: CauseEchecNotation; readonly motif: string | null };

const CHARGEMENT: EtatRevue = { statut: 'chargement' };
const ENREGISTREE: ResultatNotation = { issue: 'enregistree' };

/** Une nouvelle lecture a-t-elle une chance de réussir ? Pas pour une demande introuvable ou d'autrui. */
export function peutReessayer(cause: CauseEchecLecture): boolean {
  return cause !== 'INTROUVABLE';
}

/**
 * Revue en double aveugle d'une demande, telle que la boîte d'évaluation l'affiche (équivalent du `RevueCubit` du client
 * mobile). Le serveur fait autorité : la revue affichée est toujours celle qu'il a rendue (lecture, réponse à la note,
 * ou relecture après un refus), jamais un état déduit par l'application.
 *
 * Fourni par la boîte (une instance par boîte, une demande par instance) : sa fermeture abandonne les appels en cours,
 * sans rien émettre ensuite.
 */
@Injectable()
export class SuiviRevue {
  private readonly depot = inject(REVUES_DEMANDES_REPOSITORY);
  private readonly destroyRef = inject(DestroyRef);
  private demandeId: string | null = null;

  private readonly etatCourant = signal<EtatRevue>(CHARGEMENT);
  private readonly derniereNotation = signal<ResultatNotation | null>(null);

  readonly etat = this.etatCourant.asReadonly();
  /** Issue de la dernière note demandée ; `null` avant toute note et pendant un envoi. */
  readonly resultat = this.derniereNotation.asReadonly();

  /** Commence le suivi de la revue de cette demande : elle est lue sur le serveur. */
  suivre(demandeId: string): void {
    if (this.demandeId !== null) {
      throw new Error(`SuiviRevue : une seule demande par instance (${this.demandeId}, puis ${demandeId}).`);
    }
    this.demandeId = demandeId;
    this.lire();
  }

  /** Nouvelle lecture après un échec ; sans effet pendant une lecture et une fois la revue affichée. */
  reessayer(): void {
    if (this.etatCourant().statut === 'echec') {
      this.lire();
    }
  }

  /** Envoie la note si le serveur en attend une du lecteur ; sur un refus (409), relit la revue pour montrer son état réel. */
  noter(saisie: SaisieRevue): void {
    const courant = this.etatCourant();
    if (courant.statut !== 'chargee' || courant.envoiEnCours || !peutNoter(courant.revue)) {
      return;
    }
    this.derniereNotation.set(null);
    this.etatCourant.set({ statut: 'chargee', revue: courant.revue, envoiEnCours: true });
    this.depot
      .noter(this.idSuivi(), saisie)
      .pipe(
        map((revue): IssueNotation => ({ revue, resultat: ENREGISTREE })),
        catchError((erreur: unknown) => this.apresEchec(enEchecRevue(erreur), courant.revue)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ revue, resultat }) => {
        this.etatCourant.set({ statut: 'chargee', revue, envoiEnCours: false });
        this.derniereNotation.set(resultat);
      });
  }

  private lire(): void {
    this.etatCourant.set(CHARGEMENT);
    this.depot
      .consulter(this.idSuivi())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (revue) => this.etatCourant.set({ statut: 'chargee', revue, envoiEnCours: false }),
        error: (erreur: unknown) => this.etatCourant.set({ statut: 'echec', cause: causeLecture(enEchecRevue(erreur)) }),
      });
  }

  /**
   * Un refus en l'état de la revue (409) : la revue est relue pour montrer son état réel ; si elle ne peut pas l'être,
   * la revue affichée reste. Tout autre échec : rien n'est enregistré, la revue affichée reste.
   */
  private apresEchec(echec: EchecRevue, affichee: RevueDemande): Observable<IssueNotation> {
    if (echec.nature !== 'CONFLIT') {
      return of({ revue: affichee, resultat: { issue: 'echouee', cause: causeNotation(echec), motif: echec.motif } });
    }
    return this.depot.consulter(this.idSuivi()).pipe(
      catchError(() => of(affichee)),
      map((relue): IssueNotation => ({ revue: relue, resultat: { issue: 'refusee', motif: echec.motif } })),
    );
  }

  private idSuivi(): string {
    if (this.demandeId === null) {
      throw new Error('SuiviRevue : aucune demande suivie.');
    }
    return this.demandeId;
  }
}

interface IssueNotation {
  readonly revue: RevueDemande;
  readonly resultat: ResultatNotation;
}

/** La demande d'autrui est, pour le lecteur, introuvable : rien à réessayer (403 aujourd'hui, kartier-backend #85). */
function causeLecture(echec: EchecRevue): CauseEchecLecture {
  switch (echec.nature) {
    case 'HORS_LIGNE':
      return 'HORS_LIGNE';
    case 'INACCESSIBLE':
      return 'INTROUVABLE';
    default:
      return 'INCONNUE';
  }
}

function causeNotation(echec: EchecRevue): CauseEchecNotation {
  switch (echec.nature) {
    case 'HORS_LIGNE':
    case 'SAISIE_REFUSEE':
    case 'INACCESSIBLE':
      return echec.nature;
    default:
      return 'INCONNUE';
  }
}
