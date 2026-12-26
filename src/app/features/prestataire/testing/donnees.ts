import { DemandeRecue } from '../domain/models/demande-recue.model';
import { ProfilPrestataire, ServicePrestataire } from '../domain/models/profil-prestataire.model';
import { MetriqueTrustScore, TrustScore } from '../domain/models/trust-score.model';
import { DossierKyc } from '../domain/models/verification.model';

/** Jeux de données de test, valides par défaut ; chaque test ne précise que ce qui compte pour lui. */

export function unService(champs: Partial<ServicePrestataire> = {}): ServicePrestataire {
  return {
    id: 's1',
    categorie: 'PLOMBERIE',
    titre: 'Réparation de fuites',
    description: 'Intervention rapide à domicile.',
    tarif: 5000,
    disponible: true,
    ...champs,
  };
}

export function unProfil(champs: Partial<ProfilPrestataire> = {}): ProfilPrestataire {
  return {
    id: 'u1',
    nom: 'Awa Koné',
    email: 'awa@exemple.ci',
    telephone: '+225 01 02 03 04',
    photoUrl: null,
    quartierNom: 'Cocody',
    noteMoyenne: 4.6,
    nbEvaluations: 12,
    services: [unService()],
    evaluations: [],
    ...champs,
  };
}

export function uneDemande(champs: Partial<DemandeRecue> = {}): DemandeRecue {
  return {
    id: 'd1',
    clientId: 'c1',
    clientNom: 'Koffi A.',
    prestataireId: 'u1',
    prestataireNom: 'Awa Koné',
    categorie: 'PLOMBERIE',
    titre: 'Fuite sous l’évier',
    description: 'Fuite importante, intervention rapide souhaitée.',
    adresse: 'Cocody, Angré',
    statut: 'OUVERTE',
    createdAt: '2026-12-20T10:30:00',
    updatedAt: '2026-12-20T10:30:00',
    ...champs,
  };
}

export function uneMetrique(champs: Partial<MetriqueTrustScore> = {}): MetriqueTrustScore {
  return { code: 'NOTE', poids: 30, statut: 'DISPONIBLE', valeur: 92, observations: 12, ...champs };
}

export function unTrustScore(champs: Partial<TrustScore> = {}): TrustScore {
  return {
    prestataireId: 'u1',
    statut: 'CALCULE',
    score: 78,
    couverture: 85,
    metriques: [
      uneMetrique({ code: 'NOTE', poids: 30, valeur: 92 }),
      uneMetrique({ code: 'COMPLETION', poids: 25, valeur: 80, observations: 10 }),
      uneMetrique({ code: 'TEMPS_REPONSE', poids: 15, statut: 'INDISPONIBLE', valeur: null, observations: null }),
      uneMetrique({ code: 'VERIFICATION', poids: 15, valeur: 0, observations: 1 }),
      uneMetrique({ code: 'LITIGES', poids: 15, valeur: 100, observations: 6 }),
    ],
    ...champs,
  };
}

export function unDossierKyc(champs: Partial<DossierKyc> = {}): DossierKyc {
  return { statut: 'NOT_SUBMITTED', typeDocument: null, soumisLe: null, decideLe: null, motifRefus: null, ...champs };
}
