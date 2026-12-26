import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { messageErreurHttp } from '../../../core/http/message-erreur';
import { EN_CHARGEMENT, EtatChargement, etatErreur, etatPret } from '../../../shared/etat/etat-chargement';
import { ResumeTrustScore } from '../domain/models/trust-score.model';
import { TRUST_SCORES_REPOSITORY } from '../domain/repositories/utilisateurs.repositories';

/** Lectures simultanées au plus : chaque Trust Score coûte quatre requêtes au serveur. */
export const CONCURRENCE_TRUST_SCORES = 4;

/**
 * Trust Scores de l'annuaire. Le backend n'a pas d'endpoint groupé : un score se lit prestataire par prestataire, et
 * seulement pour ceux qui sont affichés, au plus quatre à la fois. Quand l'affichage change (page, vue, recherche),
 * seules les lectures des prestataires qui ne sont plus affichés sont abandonnées ; celles des prestataires toujours
 * affichés continuent. Un résultat est gardé jusqu'à l'actualisation. Fourni par la page (une instance par page).
 */
@Injectable()
export class ChargeurTrustScores {
  private readonly depot = inject(TRUST_SCORES_REPOSITORY);
  private readonly resultats = signal<ReadonlyMap<string, EtatChargement<ResumeTrustScore>>>(new Map());
  /** Lectures en cours, par prestataire. */
  private readonly enCours = new Map<string, Subscription>();
  /** Prestataires affichés dont la lecture attend une place, dans l'ordre d'affichage. */
  private file: string[] = [];
  private affiches: readonly string[] = [];
  private detruit = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.detruit = true;
      this.annulerTout();
    });
  }

  /** État du Trust Score d'un prestataire : en chargement tant qu'aucun résultat n'est connu. */
  etatDe(prestataireId: string): EtatChargement<ResumeTrustScore> {
    return this.resultats().get(prestataireId) ?? EN_CHARGEMENT;
  }

  /** Prestataires désormais affichés (dans l'ordre) ; un affichage identique au précédent est ignoré. */
  afficher(prestataireIds: readonly string[]): void {
    if (memesIdentifiants(prestataireIds, this.affiches)) {
      return;
    }
    this.affiches = prestataireIds;
    const visibles = new Set(prestataireIds);
    for (const id of [...this.enCours.keys()]) {
      if (!visibles.has(id)) {
        this.annuler(id);
      }
    }
    this.file = prestataireIds.filter((id) => !this.resultats().has(id) && !this.enCours.has(id));
    this.pomper();
  }

  /**
   * Relit un Trust Score : après un échec, ou une action qui le modifie (badge « vérifié »). Une lecture en cours de ce
   * prestataire est abandonnée (elle précède le changement) ; un prestataire qui n'est plus affiché sera relu à son
   * retour.
   */
  relire(prestataireId: string): void {
    this.oublier(prestataireId);
    this.annuler(prestataireId);
    if (this.affiches.includes(prestataireId) && !this.file.includes(prestataireId)) {
      this.file.unshift(prestataireId);
    }
    this.pomper();
  }

  /**
   * Oublie tout (actualisation) : résultats, affichage courant et lectures en cours. Le prochain affichage relit ses
   * prestataires, même identique au précédent.
   */
  vider(): void {
    this.annulerTout();
    this.affiches = [];
    this.resultats.set(new Map());
  }

  private pomper(): void {
    while (!this.detruit && this.enCours.size < CONCURRENCE_TRUST_SCORES && this.file.length > 0) {
      this.lire(this.file.shift()!);
    }
  }

  private lire(prestataireId: string): void {
    const lecture = new Subscription();
    this.enCours.set(prestataireId, lecture);
    lecture.add(
      this.depot.trustScore(prestataireId).subscribe({
        next: (trustScore) => this.enregistrer(prestataireId, etatPret(trustScore)),
        error: (erreur: unknown) => {
          this.enregistrer(prestataireId, etatErreur(messageErreurHttp(erreur, 'Trust Score indisponible.')));
          this.terminer(prestataireId, lecture);
        },
        complete: () => this.terminer(prestataireId, lecture),
      }),
    );
  }

  private terminer(prestataireId: string, lecture: Subscription): void {
    if (this.enCours.get(prestataireId) === lecture) {
      this.enCours.delete(prestataireId);
    }
    this.pomper();
  }

  private annuler(prestataireId: string): void {
    this.enCours.get(prestataireId)?.unsubscribe();
    this.enCours.delete(prestataireId);
  }

  private annulerTout(): void {
    for (const lecture of this.enCours.values()) {
      lecture.unsubscribe();
    }
    this.enCours.clear();
    this.file = [];
  }

  private enregistrer(prestataireId: string, etat: EtatChargement<ResumeTrustScore>): void {
    this.resultats.update((resultats) => new Map(resultats).set(prestataireId, etat));
  }

  private oublier(prestataireId: string): void {
    this.resultats.update((resultats) => {
      const suivant = new Map(resultats);
      suivant.delete(prestataireId);
      return suivant;
    });
  }
}

function memesIdentifiants(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}
