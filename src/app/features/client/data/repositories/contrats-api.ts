import { Facultatif, nombreFacultatif, texteFacultatif } from '../../../../core/http/champs-facultatifs';
import { DemandeClient } from '../../domain/models/demande-client.model';
import { Devis } from '../../domain/models/devis.model';
import { FichePrestataire, ServiceFiche } from '../../domain/models/fiche-prestataire.model';
import { AvisRecu, ProfilClient } from '../../domain/models/profil-client.model';
import { Sequestre } from '../../domain/models/sequestre.model';
import { MetriqueMatching, ServiceTrouve } from '../../domain/models/service-trouve.model';

/**
 * Contrats JSON de l'API (records `web/dto/response` du backend, branche main) et leur traduction en modèles du
 * domaine. Un champ facultatif absent ou vide devient `null`. Les champs que les pages client n'utilisent pas
 * (coordonnées du prestataire dans la recherche, services du profil du client) sont déclarés mais pas repris.
 */

/** `ServiceTrouveResponse` (`GET /services/search`). */
export interface ServiceTrouveApi {
  id: string;
  prestataireId: string;
  prestataireNom: string;
  prestatairePhotoUrl?: Facultatif<string>;
  prestataireLatitude?: Facultatif<number>;
  prestataireLongitude?: Facultatif<number>;
  categorie: string;
  titre: string;
  description?: Facultatif<string>;
  tarif?: Facultatif<number>;
  disponible: boolean;
  distanceKm?: Facultatif<number>;
  prestataireVerifie: boolean;
  scoreMatching: number;
  detailMatching: {
    rayonKm: number;
    trustScore?: Facultatif<number>;
    demandesEnCours: number;
    collaborations: number;
    metriques?: Facultatif<{ code: string; poids: number; valeur: number; statut: string }[]>;
  };
}

/** `DemandeResponse` (`GET /demandes/mes-demandes`, `POST /demandes`, `PUT /demandes/{id}/statut`). */
export interface DemandeApi {
  id: string;
  clientId: string;
  clientNom: string;
  prestataireId?: Facultatif<string>;
  prestataireNom?: Facultatif<string>;
  categorie: string;
  titre: string;
  description?: Facultatif<string>;
  adresse?: Facultatif<string>;
  latitude?: Facultatif<number>;
  longitude?: Facultatif<number>;
  statut: string;
  /** Vide dans les réponses de `POST /demandes` et `PUT /demandes/{id}/statut` (horodatages non relus par le backend). */
  createdAt?: Facultatif<string>;
  updatedAt?: Facultatif<string>;
}

/** `DevisResponse` (`GET /demandes/{id}/devis`, `PUT /devis/{id}/accepter|refuser`). */
export interface DevisApi {
  id: string;
  demandeId: string;
  prestataireId: string;
  montantXof: number;
  description: string;
  statut: string;
  proposeLe: string;
  expireLe: string;
  clotureLe?: Facultatif<string>;
}

/** `SequestreResponse` (`GET /demandes/{id}/sequestre`, `PUT .../liberer`). */
export interface SequestreApi {
  id: string;
  demandeId: string;
  devisId: string;
  montantXof: number;
  statut: string;
  creeLe: string;
  encaisseLe?: Facultatif<string>;
  motifCloture?: Facultatif<string>;
  closLe?: Facultatif<string>;
  partPrestataireXof?: Facultatif<number>;
  partClientXof?: Facultatif<number>;
  reglement?: Facultatif<string>;
  reglementTransmisLe?: Facultatif<string>;
  etatLitige: string;
  liberationAutomatiqueLe?: Facultatif<string>;
}

/** `PrestataireProfileResponse.EvaluationItem` : une évaluation reçue, déjà révélée (double aveugle). */
export interface EvaluationApi {
  id: string;
  evaluateurNom: string;
  note: number;
  commentaire?: Facultatif<string>;
  createdAt: string;
}

/** `PrestataireProfileResponse` (`GET /users/me`, `PUT /users/me`), le contrat de profil de tous les rôles. */
export interface ProfilApi {
  id: string;
  nom: string;
  email: string;
  telephone?: Facultatif<string>;
  photoUrl?: Facultatif<string>;
  quartierNom?: Facultatif<string>;
  noteMoyenne?: Facultatif<number>;
  nbEvaluations: number;
  services?: Facultatif<unknown[]>;
  evaluations?: Facultatif<EvaluationApi[]>;
}

/** `PrestataireProfileResponse.ServiceItem`. */
export interface ServiceItemApi {
  id: string;
  categorie: string;
  titre: string;
  description?: Facultatif<string>;
  tarif?: Facultatif<number>;
  disponible: boolean;
}

/**
 * `PrestataireProfileResponse` d'un autre utilisateur (`GET /users/{id}/profile`), réduit à ce qu'un client a le droit
 * de voir. Le serveur y met aussi `email` et `telephone` (backend #81) : ils ne sont volontairement pas déclarés ici, et
 * `versFichePrestataire` ne recopie que les champs nommés, jamais la réponse entière.
 */
export interface FichePrestataireApi {
  id: string;
  nom: string;
  photoUrl?: Facultatif<string>;
  quartierNom?: Facultatif<string>;
  noteMoyenne?: Facultatif<number>;
  nbEvaluations: number;
  services?: Facultatif<ServiceItemApi[]>;
  evaluations?: Facultatif<EvaluationApi[]>;
}

export function versServiceTrouve(s: ServiceTrouveApi): ServiceTrouve {
  const d = s.detailMatching;
  return {
    id: s.id,
    prestataireId: s.prestataireId,
    prestataireNom: s.prestataireNom,
    prestatairePhotoUrl: texteFacultatif(s.prestatairePhotoUrl),
    categorie: s.categorie,
    titre: s.titre,
    description: texteFacultatif(s.description),
    tarif: nombreFacultatif(s.tarif),
    distanceKm: nombreFacultatif(s.distanceKm),
    prestataireVerifie: s.prestataireVerifie,
    scoreMatching: s.scoreMatching,
    detail: {
      rayonKm: d.rayonKm,
      trustScore: nombreFacultatif(d.trustScore),
      demandesEnCours: d.demandesEnCours,
      collaborations: d.collaborations,
      metriques: (d.metriques ?? []).map((m): MetriqueMatching => ({ code: m.code, poids: m.poids, valeur: m.valeur, statut: m.statut })),
    },
  };
}

export function versDemande(d: DemandeApi): DemandeClient {
  return {
    id: d.id,
    prestataireId: texteFacultatif(d.prestataireId),
    prestataireNom: texteFacultatif(d.prestataireNom),
    categorie: d.categorie,
    titre: d.titre,
    description: texteFacultatif(d.description),
    adresse: texteFacultatif(d.adresse),
    statut: d.statut,
    createdAt: texteFacultatif(d.createdAt),
    updatedAt: texteFacultatif(d.updatedAt),
  };
}

export function versDevis(d: DevisApi): Devis {
  return {
    id: d.id,
    demandeId: d.demandeId,
    prestataireId: d.prestataireId,
    montantXof: d.montantXof,
    description: d.description,
    statut: d.statut,
    proposeLe: d.proposeLe,
    expireLe: d.expireLe,
    clotureLe: texteFacultatif(d.clotureLe),
  };
}

export function versSequestre(s: SequestreApi): Sequestre {
  return {
    id: s.id,
    demandeId: s.demandeId,
    devisId: s.devisId,
    montantXof: s.montantXof,
    statut: s.statut,
    creeLe: s.creeLe,
    encaisseLe: texteFacultatif(s.encaisseLe),
    motifCloture: texteFacultatif(s.motifCloture),
    closLe: texteFacultatif(s.closLe),
    partPrestataireXof: nombreFacultatif(s.partPrestataireXof),
    partClientXof: nombreFacultatif(s.partClientXof),
    reglement: texteFacultatif(s.reglement),
    reglementTransmisLe: texteFacultatif(s.reglementTransmisLe),
    etatLitige: s.etatLitige,
    liberationAutomatiqueLe: texteFacultatif(s.liberationAutomatiqueLe),
  };
}

function versAvis(e: EvaluationApi): AvisRecu {
  return { id: e.id, evaluateurNom: e.evaluateurNom, note: e.note, commentaire: texteFacultatif(e.commentaire), createdAt: e.createdAt };
}

function versServiceFiche(s: ServiceItemApi): ServiceFiche {
  return {
    id: s.id,
    categorie: s.categorie,
    titre: s.titre,
    description: texteFacultatif(s.description),
    tarif: nombreFacultatif(s.tarif),
    disponible: s.disponible,
  };
}

/** Fiche publique : seuls les champs nommés sont repris, aucune coordonnée (backend #81). */
export function versFichePrestataire(p: FichePrestataireApi): FichePrestataire {
  return {
    id: p.id,
    nom: p.nom,
    photoUrl: texteFacultatif(p.photoUrl),
    quartierNom: texteFacultatif(p.quartierNom),
    noteMoyenne: nombreFacultatif(p.noteMoyenne),
    nbEvaluations: p.nbEvaluations,
    services: (p.services ?? []).map(versServiceFiche),
    avis: (p.evaluations ?? []).map(versAvis),
  };
}

export function versProfil(p: ProfilApi): ProfilClient {
  return {
    id: p.id,
    nom: p.nom,
    email: p.email,
    telephone: texteFacultatif(p.telephone),
    photoUrl: texteFacultatif(p.photoUrl),
    quartierNom: texteFacultatif(p.quartierNom),
    noteMoyenne: nombreFacultatif(p.noteMoyenne),
    nbEvaluations: p.nbEvaluations,
    avis: (p.evaluations ?? []).map(versAvis),
  };
}
