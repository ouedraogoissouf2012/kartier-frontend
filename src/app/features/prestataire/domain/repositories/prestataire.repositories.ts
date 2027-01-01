import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { DemandeRecue, StatutCible } from '../models/demande-recue.model';
import {
  MiseAJourProfil,
  NouveauService,
  ProfilPrestataire,
  ServicePrestataire,
  StatistiquesPrestataire,
} from '../models/profil-prestataire.model';
import { TrustScore } from '../../../../shared/trust-score/trust-score.model';
import { DossierKyc } from '../models/verification.model';
import { PiecePreparee } from '../models/piece-identite.model';

/**
 * Ports de la feature prestataire : les pages dépendent de ces interfaces, jamais de l'API. Les implémentations HTTP
 * (`data/repositories`) sont liées aux jetons par la route de l'espace prestataire (`provideDepotsPrestataire`) ; les
 * tests leur substituent des doubles en mémoire (`testing/`).
 */

/** Profil du prestataire connecté. */
export interface ProfilPrestataireRepository {
  monProfil(): Observable<ProfilPrestataire>;
  /** Renvoie le profil tel que le serveur l'a enregistré. */
  mettreAJour(miseAJour: MiseAJourProfil): Observable<ProfilPrestataire>;
  mesStatistiques(): Observable<StatistiquesPrestataire>;
}

/** Trust Score d'un prestataire (backend #6). */
export interface ConfiancePrestataireRepository {
  trustScore(prestataireId: string): Observable<TrustScore>;
}

/** Étape d'un envoi de pièce : part envoyée (de 0 à 1), puis le dossier tel que le serveur l'a enregistré. */
export type EvenementEnvoiPiece =
  | { readonly type: 'progression'; readonly part: number }
  | { readonly type: 'enregistree'; readonly dossier: DossierKyc };

/**
 * Vérification d'identité du prestataire connecté (backend #8) : son dossier, et l'envoi de sa pièce. L'identité vient
 * toujours du jeton. Les erreurs émises sont des `EchecKyc` (`echec-kyc.model.ts`).
 */
export interface VerificationIdentiteRepository {
  monDossier(): Observable<DossierKyc>;
  /**
   * Envoie la pièce : émet la progression, puis le dossier enregistré, en attente d'examen (tout autre dossier est un
   * échec). Se désabonner abandonne l'envoi.
   */
  envoyer(piece: PiecePreparee): Observable<EvenementEnvoiPiece>;
}

/**
 * Préparation du fichier choisi (`piece-identite.model.ts`) : format reconnu aux octets, taille, photo réencodée sans
 * métadonnées. Les erreurs émises sont des `EchecPiece`.
 */
export interface PreparateurPiece {
  preparer(fichier: File): Observable<PiecePreparee>;
}

/** Services publiés par le prestataire connecté. */
export interface ServicesPrestataireRepository {
  mesServices(): Observable<readonly ServicePrestataire[]>;
  publier(service: NouveauService): Observable<void>;
}

/** Demandes reçues par le prestataire connecté. */
export interface DemandesRecuesRepository {
  /** Du plus récent au plus ancien (tri du serveur). */
  lister(): Observable<readonly DemandeRecue[]>;
  /** Renvoie la demande telle que le serveur l'a enregistrée. */
  changerStatut(demandeId: string, cible: StatutCible): Observable<DemandeRecue>;
}

export const PROFIL_PRESTATAIRE_REPOSITORY = new InjectionToken<ProfilPrestataireRepository>('ProfilPrestataireRepository');
export const CONFIANCE_PRESTATAIRE_REPOSITORY = new InjectionToken<ConfiancePrestataireRepository>('ConfiancePrestataireRepository');
export const SERVICES_PRESTATAIRE_REPOSITORY = new InjectionToken<ServicesPrestataireRepository>('ServicesPrestataireRepository');
export const DEMANDES_RECUES_REPOSITORY = new InjectionToken<DemandesRecuesRepository>('DemandesRecuesRepository');
export const VERIFICATION_IDENTITE_REPOSITORY = new InjectionToken<VerificationIdentiteRepository>(
  'VerificationIdentiteRepository',
);
export const PREPARATEUR_PIECE = new InjectionToken<PreparateurPiece>('PreparateurPiece');
