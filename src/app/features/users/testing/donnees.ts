import { Compte } from '../domain/models/compte.model';
import { DossierKyc } from '../domain/models/dossier-kyc.model';
import { ProfilPublic } from '../domain/models/profil-public.model';
import { ResumeTrustScore } from '../domain/models/trust-score.model';

/** Données de test de l'administration des utilisateurs (valeurs fictives). */

export function unCompte(surcharge: Partial<Compte> = {}): Compte {
  return {
    id: 'u1',
    nom: 'Awa Koné',
    email: 'awa@exemple.ci',
    telephone: null,
    role: 'PRESTATAIRE',
    actif: true,
    verifie: false,
    createdAt: '2026-12-01T09:00:00',
    ...surcharge,
  };
}

export function unDossierKyc(surcharge: Partial<DossierKyc> = {}): DossierKyc {
  return {
    prestataireId: 'u1',
    statut: 'PENDING',
    typeDocument: 'JPEG',
    soumisLe: '2026-12-20T10:30:00',
    decideLe: null,
    motifRefus: null,
    ...surcharge,
  };
}

export function unTrustScore(surcharge: Partial<ResumeTrustScore> = {}): ResumeTrustScore {
  return { prestataireId: 'u1', statut: 'CALCULE', score: 72, couverture: 100, ...surcharge };
}

export function unProfilPublic(surcharge: Partial<ProfilPublic> = {}): ProfilPublic {
  return {
    prestataireId: 'u1',
    quartierNom: 'Cocody, Abidjan',
    noteMoyenne: 4.5,
    nbEvaluations: 2,
    services: [{ id: 's1', categorie: 'PLOMBERIE', titre: 'Réparation de fuites', tarif: 5000, disponible: true }],
    ...surcharge,
  };
}
