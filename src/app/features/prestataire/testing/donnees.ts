import { DemandeRecue } from '../domain/models/demande-recue.model';
import { ProfilPrestataire, ServicePrestataire } from '../domain/models/profil-prestataire.model';
import { DossierKyc } from '../domain/models/verification.model';
import { PiecePreparee } from '../domain/models/piece-identite.model';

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

export function unDossierKyc(champs: Partial<DossierKyc> = {}): DossierKyc {
  return { statut: 'NOT_SUBMITTED', typeDocument: null, soumisLe: null, decideLe: null, motifRefus: null, ...champs };
}

/** Dates de serveur (`LocalDateTime`) des dossiers de test : 24 et 25 décembre 2026. */
export const SOUMIS_LE = '2026-12-24T09:15:30.123456';
export const DECIDE_LE = '2026-12-25T16:02:00';
export const MOTIF_REFUS = 'Photo floue : les informations ne sont pas lisibles.\nReprenez-la à la lumière du jour.';

export function unDossierEnAttente(champs: Partial<DossierKyc> = {}): DossierKyc {
  return unDossierKyc({ statut: 'PENDING', typeDocument: 'JPEG', soumisLe: SOUMIS_LE, ...champs });
}

export function unDossierValide(champs: Partial<DossierKyc> = {}): DossierKyc {
  return unDossierEnAttente({ statut: 'APPROVED', decideLe: DECIDE_LE, ...champs });
}

export function unDossierRefuse(champs: Partial<DossierKyc> = {}): DossierKyc {
  return unDossierEnAttente({ statut: 'REJECTED', decideLe: DECIDE_LE, motifRefus: MOTIF_REFUS, ...champs });
}

export function unePiecePreparee(champs: Partial<PiecePreparee> = {}): PiecePreparee {
  return {
    format: 'JPEG',
    contenu: new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xdb, 1, 2, 3])], { type: 'image/jpeg' }),
    nomOrigine: 'cni-recto.jpg',
    metadonneesRetirees: true,
    ...champs,
  };
}
