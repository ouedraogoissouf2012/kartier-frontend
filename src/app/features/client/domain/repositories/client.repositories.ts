import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { TrustScore } from '../../../../shared/trust-score/trust-score.model';
import { DemandeClient, NouvelleDemande } from '../models/demande-client.model';
import { Devis } from '../models/devis.model';
import { FichePrestataire } from '../models/fiche-prestataire.model';
import { MiseAJourProfilClient, ProfilClient } from '../models/profil-client.model';
import { Sequestre } from '../models/sequestre.model';
import { CriteresRecherche, ServiceTrouve } from '../models/service-trouve.model';

/**
 * Ports de la feature client : les pages dépendent de ces interfaces, jamais de l'API. Les implémentations HTTP
 * (`data/repositories`) sont liées aux jetons par la route de l'espace client (`provideDepotsClient`) ; les tests leur
 * substituent des doubles en mémoire (`testing/`). L'acteur est toujours l'utilisateur du jeton : aucun port ne prend
 * l'identifiant du client.
 */

/** Recherche de services à proximité, classée par le serveur (score de matching, backend #13). */
export interface RechercheServicesRepository {
  /** Au plus 50 services disponibles, dans l'ordre du serveur (le plus pertinent d'abord). */
  rechercher(criteres: CriteresRecherche): Observable<readonly ServiceTrouve[]>;
}

/** Demandes du client connecté. */
export interface DemandesClientRepository {
  /** De la plus récente à la plus ancienne (tri du serveur). */
  mesDemandes(): Observable<readonly DemandeClient[]>;
  /** Renvoie la demande telle que le serveur l'a enregistrée. */
  creer(demande: NouvelleDemande): Observable<DemandeClient>;
  /** Annule une demande encore ouverte ; renvoie la demande enregistrée (409 si elle a changé entre-temps). */
  annuler(demandeId: string): Observable<DemandeClient>;
}

/** Devis d'une demande du client (backend #49). */
export interface DevisRepository {
  /** Historique des devis, le plus récent d'abord. */
  devisDe(demandeId: string): Observable<readonly Devis[]>;
  /** Accepte un devis en attente : le montant est figé et le séquestre s'ouvre. Renvoie le devis enregistré. */
  accepter(devisId: string): Observable<Devis>;
  refuser(devisId: string): Observable<Devis>;
}

/** Séquestre des fonds d'une demande (backend #5). */
export interface SequestreRepository {
  /** Séquestre de la demande ; `null` s'il n'en existe pas (aucun devis accepté). */
  sequestreDe(demandeId: string): Observable<Sequestre | null>;
  /** Confirme la prestation terminée et libère les fonds au prestataire ; renvoie le séquestre enregistré. */
  liberer(demandeId: string): Observable<Sequestre>;
}

/** Profil du client connecté. */
export interface ProfilClientRepository {
  monProfil(): Observable<ProfilClient>;
  /** Renvoie le profil tel que le serveur l'a enregistré. */
  mettreAJour(miseAJour: MiseAJourProfilClient): Observable<ProfilClient>;
}

/** Fiche publique d'un prestataire et ses signaux de confiance, consultés par le client avant de le solliciter. */
export interface FichesPrestatairesRepository {
  /** Profil public, sans aucune coordonnée (backend #81). */
  fiche(prestataireId: string): Observable<FichePrestataire>;
  /** Trust Score complet, recalculé par le serveur à chaque lecture (backend #6) ; 404 si ce n'est pas un prestataire. */
  trustScore(prestataireId: string): Observable<TrustScore>;
}

export const RECHERCHE_SERVICES_REPOSITORY = new InjectionToken<RechercheServicesRepository>('RechercheServicesRepository');
export const DEMANDES_CLIENT_REPOSITORY = new InjectionToken<DemandesClientRepository>('DemandesClientRepository');
export const DEVIS_REPOSITORY = new InjectionToken<DevisRepository>('DevisRepository');
export const SEQUESTRE_REPOSITORY = new InjectionToken<SequestreRepository>('SequestreRepository');
export const PROFIL_CLIENT_REPOSITORY = new InjectionToken<ProfilClientRepository>('ProfilClientRepository');
export const FICHES_PRESTATAIRES_REPOSITORY = new InjectionToken<FichesPrestatairesRepository>('FichesPrestatairesRepository');
