import { Facultatif, nombreFacultatif as nombre, texteFacultatif as texte } from '../../../../core/http/champs-facultatifs';
import { Compte } from '../../domain/models/compte.model';
import { DecisionKyc, DossierKyc } from '../../domain/models/dossier-kyc.model';
import { ProfilPublic } from '../../domain/models/profil-public.model';
import { ResumeTrustScore } from '../../domain/models/trust-score.model';

/**
 * Contrats JSON de l'API d'administration (records `web/dto` du backend, branche main) et leur traduction en modèles
 * du domaine. Un champ facultatif absent ou vide devient `null` : les pages n'ont qu'un seul « absent » à traiter.
 * Les champs inutiles à l'administration (identifiant du décideur KYC, métriques du Trust Score, photo…) sont lus
 * mais non conservés.
 */

/** `UserAdminResponse` (`GET /admin/users`, `PUT /admin/users/{id}/toggle-actif`, `…/toggle-verifie`). */
export interface CompteApi {
  id: string;
  nom: string;
  email: string;
  telephone?: Facultatif<string>;
  role: string;
  actif: boolean;
  verifie: boolean;
  createdAt?: Facultatif<string>;
}

/** `DossierKycResponse` (`GET /admin/kyc?statut=…`, `PUT /admin/users/{id}/kyc-status`). */
export interface DossierKycApi {
  prestataireId: string;
  statut: string;
  typeDocument?: Facultatif<string>;
  soumisLe?: Facultatif<string>;
  decideLe?: Facultatif<string>;
  decidePar?: Facultatif<string>;
  motifRefus?: Facultatif<string>;
}

/** Corps de `PUT /admin/users/{id}/kyc-status` (`DecisionKycRequest`) : le motif n'accompagne qu'un refus. */
export type DecisionKycApi = { statut: 'APPROVED' } | { statut: 'REJECTED'; motif: string };

/** `TrustScoreResponse` (`GET /prestataires/{id}/trust-score`), réduit aux champs du résumé. */
export interface TrustScoreApi {
  prestataireId: string;
  statut: string;
  score?: Facultatif<number>;
  couverture: number;
}

/** `PrestataireProfileResponse.ServiceItem`. */
export interface ServicePublieApi {
  id: string;
  categorie: string;
  titre: string;
  tarif?: Facultatif<number>;
  disponible: boolean;
}

/** `PrestataireProfileResponse` (`GET /users/{id}/profile`), réduit à ce que l'annuaire ne montre pas déjà. */
export interface ProfilPublicApi {
  id: string;
  quartierNom?: Facultatif<string>;
  noteMoyenne?: Facultatif<number>;
  nbEvaluations: number;
  services?: Facultatif<ServicePublieApi[]>;
}

export function versCompte(c: CompteApi): Compte {
  return {
    id: c.id,
    nom: c.nom,
    email: c.email,
    telephone: texte(c.telephone),
    role: c.role,
    actif: c.actif,
    verifie: c.verifie,
    createdAt: texte(c.createdAt),
  };
}

export function versDossierKyc(d: DossierKycApi): DossierKyc {
  return {
    prestataireId: d.prestataireId,
    statut: d.statut,
    typeDocument: texte(d.typeDocument),
    soumisLe: texte(d.soumisLe),
    decideLe: texte(d.decideLe),
    motifRefus: texte(d.motifRefus),
  };
}

export function versDecisionKycApi(decision: DecisionKyc): DecisionKycApi {
  return decision.statut === 'APPROVED' ? { statut: 'APPROVED' } : { statut: 'REJECTED', motif: decision.motif };
}

export function versResumeTrustScore(t: TrustScoreApi): ResumeTrustScore {
  return { prestataireId: t.prestataireId, statut: t.statut, score: nombre(t.score), couverture: t.couverture };
}

export function versProfilPublic(p: ProfilPublicApi): ProfilPublic {
  return {
    prestataireId: p.id,
    quartierNom: texte(p.quartierNom),
    noteMoyenne: nombre(p.noteMoyenne),
    nbEvaluations: p.nbEvaluations,
    services: (p.services ?? []).map((s) => ({
      id: s.id,
      categorie: s.categorie,
      titre: s.titre,
      tarif: nombre(s.tarif),
      disponible: s.disponible,
    })),
  };
}
