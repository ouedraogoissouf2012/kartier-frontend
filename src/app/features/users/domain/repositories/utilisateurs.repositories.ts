import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { Compte } from '../models/compte.model';
import { DecisionKyc, DossierKyc, PieceIdentite } from '../models/dossier-kyc.model';
import { ProfilPublic } from '../models/profil-public.model';
import { ResumeTrustScore } from '../models/trust-score.model';

/**
 * Ports de l'administration des utilisateurs : les pages dépendent de ces interfaces, jamais de l'API. Les
 * implémentations HTTP (`data/repositories`) sont liées aux jetons par la route de l'espace administrateur
 * (`provideDepotsUtilisateurs`) ; les tests leur substituent des doubles en mémoire (`testing/`). L'administrateur est
 * toujours celui du jeton : aucun port ne prend son identifiant.
 */

/** Comptes de la plateforme (`/admin/users`). */
export interface ComptesRepository {
  /** Tous les comptes : le serveur ne pagine pas (backend #32). */
  lister(): Observable<readonly Compte[]>;
  /**
   * Bascule le compte entre actif et désactivé ; renvoie le compte enregistré. C'est une bascule, pas une consigne :
   * si un autre administrateur a changé le compte entre-temps, le résultat n'est pas celui que l'on visait.
   */
  basculerActivation(compteId: string): Observable<Compte>;
  /** Bascule le badge « vérifié » ; renvoie le compte enregistré (même réserve que l'activation). */
  basculerVerification(compteId: string): Observable<Compte>;
}

/** Vérification des pièces d'identité (backend #8). */
export interface KycAdminRepository {
  /** Dossiers enregistrés, tous statuts confondus ; un prestataire sans dossier n'a rien soumis. */
  dossiers(): Observable<readonly DossierKyc[]>;
  /** Pièce d'un prestataire ; chaque lecture est journalisée par le serveur. */
  piece(prestataireId: string): Observable<PieceIdentite>;
  /** Décision sur une pièce en attente ; renvoie le dossier enregistré (409 s'il n'est plus en attente). */
  decider(prestataireId: string, decision: DecisionKyc): Observable<DossierKyc>;
}

/** Trust Score d'un prestataire, recalculé par le serveur à chaque lecture (backend #6). */
export interface TrustScoresRepository {
  trustScore(prestataireId: string): Observable<ResumeTrustScore>;
}

/** Profil public d'un prestataire, tel que les clients le voient. */
export interface ProfilsPublicsRepository {
  profil(prestataireId: string): Observable<ProfilPublic>;
}

export const COMPTES_REPOSITORY = new InjectionToken<ComptesRepository>('ComptesRepository');
export const KYC_ADMIN_REPOSITORY = new InjectionToken<KycAdminRepository>('KycAdminRepository');
export const TRUST_SCORES_REPOSITORY = new InjectionToken<TrustScoresRepository>('TrustScoresRepository');
export const PROFILS_PUBLICS_REPOSITORY = new InjectionToken<ProfilsPublicsRepository>('ProfilsPublicsRepository');
