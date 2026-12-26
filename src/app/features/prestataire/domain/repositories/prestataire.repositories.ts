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

/** Signaux de confiance : Trust Score (backend #6) et vérification d'identité (backend #8). */
export interface ConfiancePrestataireRepository {
  trustScore(prestataireId: string): Observable<TrustScore>;
  monDossierKyc(): Observable<DossierKyc>;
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
