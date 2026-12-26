import { DemandeClient } from '../domain/models/demande-client.model';
import { Devis } from '../domain/models/devis.model';
import { FichePrestataire, ServiceFiche } from '../domain/models/fiche-prestataire.model';
import { AvisRecu, ProfilClient } from '../domain/models/profil-client.model';
import { Sequestre } from '../domain/models/sequestre.model';
import { DetailMatching, ServiceTrouve } from '../domain/models/service-trouve.model';

/** Jeux de données de test, valides par défaut ; chaque test ne précise que ce qui compte pour lui. */

export function unDetailMatching(champs: Partial<DetailMatching> = {}): DetailMatching {
  return {
    rayonKm: 5,
    trustScore: 78,
    demandesEnCours: 1,
    collaborations: 2,
    metriques: [
      { code: 'DISTANCE', poids: 35, valeur: 72, statut: 'MESUREE' },
      { code: 'TRUST_SCORE', poids: 25, valeur: 78, statut: 'MESUREE' },
      { code: 'DISPONIBILITE', poids: 20, valeur: 50, statut: 'MESUREE' },
      { code: 'HISTORIQUE', poids: 20, valeur: 66.7, statut: 'MESUREE' },
    ],
    ...champs,
  };
}

export function unServiceTrouve(champs: Partial<ServiceTrouve> = {}): ServiceTrouve {
  return {
    id: 's1',
    prestataireId: 'p1',
    prestataireNom: 'Awa Koné',
    prestatairePhotoUrl: null,
    categorie: 'PLOMBERIE',
    titre: 'Réparation de fuites',
    description: 'Intervention rapide à domicile.',
    tarif: 5000,
    distanceKm: 1.4,
    prestataireVerifie: true,
    scoreMatching: 68.9,
    detail: unDetailMatching(),
    ...champs,
  };
}

export function uneDemandeClient(champs: Partial<DemandeClient> = {}): DemandeClient {
  return {
    id: 'd1',
    prestataireId: 'p1',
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

export function unDevis(champs: Partial<Devis> = {}): Devis {
  return {
    id: 'v1',
    demandeId: 'd1',
    prestataireId: 'p1',
    montantXof: 25000,
    description: 'Remplacement du siphon et des joints, fournitures comprises.',
    statut: 'PROPOSE',
    proposeLe: '2026-12-20T12:00:00',
    expireLe: '2027-01-19T12:00:00',
    clotureLe: null,
    ...champs,
  };
}

export function unSequestre(champs: Partial<Sequestre> = {}): Sequestre {
  return {
    id: 'q1',
    demandeId: 'd1',
    devisId: 'v1',
    montantXof: 25000,
    statut: 'PENDING',
    creeLe: '2026-12-20T13:00:00',
    encaisseLe: null,
    motifCloture: null,
    closLe: null,
    partPrestataireXof: null,
    partClientXof: null,
    reglement: null,
    reglementTransmisLe: null,
    etatLitige: 'LIBRE',
    liberationAutomatiqueLe: null,
    ...champs,
  };
}

export function unAvis(champs: Partial<AvisRecu> = {}): AvisRecu {
  return { id: 'e1', evaluateurNom: 'Awa Koné', note: 5, commentaire: 'Client ponctuel et accueillant.', createdAt: '2026-12-16T09:00:00', ...champs };
}

export function unProfilClient(champs: Partial<ProfilClient> = {}): ProfilClient {
  return {
    id: 'c1',
    nom: 'Koffi Aka',
    email: 'koffi@exemple.ci',
    telephone: '+225 07 00 00 01',
    photoUrl: null,
    quartierNom: null,
    noteMoyenne: 4.5,
    nbEvaluations: 2,
    avis: [unAvis(), unAvis({ id: 'e2', evaluateurNom: 'Kouadio O.', note: 4, commentaire: null, createdAt: '2026-12-02T09:00:00' })],
    ...champs,
  };
}

export function unServiceFiche(champs: Partial<ServiceFiche> = {}): ServiceFiche {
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

/** Fiche publique d'un prestataire : jamais de coordonnées (le modèle n'en a pas). */
export function uneFiche(champs: Partial<FichePrestataire> = {}): FichePrestataire {
  return {
    id: 'p1',
    nom: 'Awa Koné',
    photoUrl: null,
    quartierNom: 'Cocody, Abidjan',
    noteMoyenne: 4.3,
    nbEvaluations: 3,
    services: [unServiceFiche()],
    avis: [unAvis({ evaluateurNom: 'Koffi A.', note: 4, commentaire: 'Travail soigné, à l’heure.' })],
    ...champs,
  };
}
