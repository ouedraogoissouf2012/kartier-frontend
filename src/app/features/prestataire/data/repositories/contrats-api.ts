import { DemandeRecue, StatutDemande } from '../../domain/models/demande-recue.model';
import {
  EvaluationRecue,
  ProfilPrestataire,
  ServicePrestataire,
  StatistiquesPrestataire,
} from '../../domain/models/profil-prestataire.model';
import { CodeMetrique, MetriqueTrustScore, StatutMetrique, StatutTrustScore, TrustScore } from '../../domain/models/trust-score.model';
import { DossierKyc, StatutKyc } from '../../domain/models/verification.model';

/**
 * Contrats JSON de l'API (records `web/dto/response` du backend, branche main) et leur traduction en modèles du domaine.
 * Un champ facultatif absent ou vide devient `null` : les pages n'ont qu'un seul « absent » à traiter.
 */

type Facultatif<T> = T | null | undefined;

export interface ServiceItemApi {
  id: string;
  categorie: string;
  titre: string;
  description?: Facultatif<string>;
  tarif?: Facultatif<number>;
  disponible: boolean;
}

export interface EvaluationItemApi {
  id: string;
  evaluateurNom: string;
  note: number;
  commentaire?: Facultatif<string>;
  createdAt: string;
}

/** `PrestataireProfileResponse` (`GET /users/me`, `PUT /users/me`). */
export interface ProfilApi {
  id: string;
  nom: string;
  email: string;
  telephone?: Facultatif<string>;
  photoUrl?: Facultatif<string>;
  quartierNom?: Facultatif<string>;
  noteMoyenne?: Facultatif<number>;
  nbEvaluations: number;
  services?: Facultatif<ServiceItemApi[]>;
  evaluations?: Facultatif<EvaluationItemApi[]>;
}

/** `PrestataireStatsResponse` (`GET /users/me/stats`). */
export interface StatistiquesApi {
  totalDemandes: number;
  demandesAcceptees: number;
  demandesTerminees: number;
  demandesRefusees: number;
  tauxAcceptation: number;
}

/** `TrustScoreResponse` (`GET /prestataires/{id}/trust-score`). */
export interface TrustScoreApi {
  prestataireId: string;
  statut: StatutTrustScore;
  score?: Facultatif<number>;
  couverture: number;
  metriques?: Facultatif<
    { code: CodeMetrique; poids: number; statut: StatutMetrique; valeur?: Facultatif<number>; observations?: Facultatif<number> }[]
  >;
}

/** `StatutKycResponse` (`GET /prestataires/kyc`). */
export interface DossierKycApi {
  statut: StatutKyc;
  typeDocument?: Facultatif<string>;
  soumisLe?: Facultatif<string>;
  decideLe?: Facultatif<string>;
  motifRefus?: Facultatif<string>;
}

/** `DemandeResponse` (`GET /demandes/recues`, `PUT /demandes/{id}/statut`). */
export interface DemandeApi {
  id: string;
  clientId: string;
  clientNom: string;
  prestataireId: string;
  prestataireNom: string;
  categorie: string;
  titre: string;
  description?: Facultatif<string>;
  adresse?: Facultatif<string>;
  statut: StatutDemande;
  createdAt: string;
  updatedAt?: Facultatif<string>;
}

/** Texte facultatif : absent, `null` ou blanc → `null`. */
function texte(valeur: Facultatif<string>): string | null {
  return valeur === null || valeur === undefined || valeur.trim() === '' ? null : valeur;
}

function nombre(valeur: Facultatif<number>): number | null {
  return valeur === null || valeur === undefined ? null : valeur;
}

export function versService(s: ServiceItemApi): ServicePrestataire {
  return {
    id: s.id,
    categorie: s.categorie,
    titre: s.titre,
    description: texte(s.description),
    tarif: nombre(s.tarif),
    disponible: s.disponible,
  };
}

function versEvaluation(e: EvaluationItemApi): EvaluationRecue {
  return { id: e.id, evaluateurNom: e.evaluateurNom, note: e.note, commentaire: texte(e.commentaire), createdAt: e.createdAt };
}

export function versProfil(p: ProfilApi): ProfilPrestataire {
  return {
    id: p.id,
    nom: p.nom,
    email: p.email,
    telephone: texte(p.telephone),
    photoUrl: texte(p.photoUrl),
    quartierNom: texte(p.quartierNom),
    noteMoyenne: nombre(p.noteMoyenne),
    nbEvaluations: p.nbEvaluations,
    services: (p.services ?? []).map(versService),
    evaluations: (p.evaluations ?? []).map(versEvaluation),
  };
}

/** Seuls les compteurs fiables : voir `StatistiquesPrestataire` (backend #27). */
export function versStatistiques(s: StatistiquesApi): StatistiquesPrestataire {
  return { totalDemandes: s.totalDemandes, demandesTerminees: s.demandesTerminees };
}

export function versTrustScore(t: TrustScoreApi): TrustScore {
  return {
    prestataireId: t.prestataireId,
    statut: t.statut,
    score: nombre(t.score),
    couverture: t.couverture,
    metriques: (t.metriques ?? []).map(
      (m): MetriqueTrustScore => ({
        code: m.code,
        poids: m.poids,
        statut: m.statut,
        valeur: nombre(m.valeur),
        observations: nombre(m.observations),
      }),
    ),
  };
}

export function versDossierKyc(d: DossierKycApi): DossierKyc {
  return {
    statut: d.statut,
    typeDocument: texte(d.typeDocument),
    soumisLe: texte(d.soumisLe),
    decideLe: texte(d.decideLe),
    motifRefus: texte(d.motifRefus),
  };
}

export function versDemande(d: DemandeApi): DemandeRecue {
  return {
    id: d.id,
    clientId: d.clientId,
    clientNom: d.clientNom,
    prestataireId: d.prestataireId,
    prestataireNom: d.prestataireNom,
    categorie: d.categorie,
    titre: d.titre,
    description: texte(d.description),
    adresse: texte(d.adresse),
    statut: d.statut,
    createdAt: d.createdAt,
    updatedAt: texte(d.updatedAt),
  };
}
