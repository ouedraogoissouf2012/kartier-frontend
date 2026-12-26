import { CategorieService, presentationCategorie } from '../../../../shared/categories/categorie-service';
import { Coordonnees } from '../../../../shared/geo/coordonnees';

/**
 * Les quatre métriques du score de matching (backend #13, `MetriqueMatching.java`), dans l'ordre de la formule :
 * 35 × distance + 25 × Trust Score + 20 × disponibilité + 20 × historique avec le client.
 */
export const METRIQUES_MATCHING = ['DISTANCE', 'TRUST_SCORE', 'DISPONIBILITE', 'HISTORIQUE'] as const;
export type CodeMetriqueMatching = (typeof METRIQUES_MATCHING)[number];

/** MESUREE : tirée des données ; NEUTRE : valeur 50 faute de mesure (Trust Score non calculé). */
export type StatutMetriqueMatching = 'MESUREE' | 'NEUTRE';

export interface MetriqueMatching {
  /** Code du backend ; un code inconnu reste affichable (voir `libelleMetrique`). */
  readonly code: CodeMetriqueMatching | string;
  /** Poids dans le score, en points sur 100. */
  readonly poids: number;
  /** Valeur normalisée de 0 à 100 ; la contribution au score vaut poids × valeur / 100. */
  readonly valeur: number;
  readonly statut: StatutMetriqueMatching | string;
}

/** Ce qui explique le classement d'un résultat (`ServiceTrouveResponse.DetailMatching`). */
export interface DetailMatching {
  readonly rayonKm: number;
  /** Trust Score du prestataire (0 à 100) ; `null` s'il n'est pas encore calculé faute d'historique. */
  readonly trustScore: number | null;
  /** Demandes en cours du prestataire, tous clients confondus. */
  readonly demandesEnCours: number;
  /** Prestations terminées entre le client qui cherche et ce prestataire (hors celles qu'il a notées 1 ou 2). */
  readonly collaborations: number;
  readonly metriques: readonly MetriqueMatching[];
}

/** Un service trouvé par la recherche (`GET /services/search`, `ServiceTrouveResponse`). */
export interface ServiceTrouve {
  readonly id: string;
  readonly prestataireId: string;
  readonly prestataireNom: string;
  readonly prestatairePhotoUrl: string | null;
  /** Code de catégorie ; une catégorie inconnue reste affichable (voir `presentationCategorie`). */
  readonly categorie: CategorieService | string;
  readonly titre: string;
  readonly description: string | null;
  /** Tarif horaire en francs CFA ; `null` = à discuter. */
  readonly tarif: number | null;
  readonly distanceKm: number | null;
  /** Compte vérifié par l'administration de Kartier (drapeau `verifie`, distinct de la vérification d'identité KYC). */
  readonly prestataireVerifie: boolean;
  /** Score de matching de 0 à 100 : il ordonne les résultats (le serveur les renvoie déjà classés). */
  readonly scoreMatching: number;
  readonly detail: DetailMatching;
}

/** Rayons proposés, en kilomètres. Le backend n'impose pas de maximum ; il renvoie au plus 50 résultats. */
export const RAYONS_KM = [2, 5, 10, 20] as const;
export type RayonKm = (typeof RAYONS_KM)[number];

/** Rayon par défaut du backend (`RayonRecherche.PAR_DEFAUT_KM`) : la recherche « de proximité ». */
export const RAYON_PAR_DEFAUT_KM: RayonKm = 5;

/** Nombre maximal de résultats renvoyés par le backend (`ClassementMatching.RESULTATS_MAX`). */
export const RESULTATS_MAX = 50;

/** Critères envoyés au serveur. */
export interface CriteresRecherche {
  readonly position: Coordonnees;
  readonly rayonKm: RayonKm;
  /** `null` : toutes catégories. */
  readonly categorie: CategorieService | null;
}

const FORMAT_KM = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const FORMAT_SCORE = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/** Distance lisible : en mètres (arrondis à 10 m) sous 1 km, en kilomètres au dixième au-delà. */
export function libelleDistance(km: number): string {
  if (km < 1) {
    return `${Math.round((km * 1000) / 10) * 10} m`;
  }
  return `${FORMAT_KM.format(km)} km`;
}

/** Score de matching arrondi à l'unité, sur 100. */
export function libelleScore(score: number): string {
  return `${FORMAT_SCORE.format(score)} / 100`;
}

const LIBELLES_METRIQUE: Readonly<Record<CodeMetriqueMatching, string>> = {
  DISTANCE: 'Proximité',
  TRUST_SCORE: 'Trust Score',
  DISPONIBILITE: 'Disponibilité',
  HISTORIQUE: 'Historique avec vous',
};

export function libelleMetrique(code: string): string {
  return (METRIQUES_MATCHING as readonly string[]).includes(code) ? LIBELLES_METRIQUE[code as CodeMetriqueMatching] : code;
}

/** Une ligne de l'explication du classement : la métrique, le fait mesuré et sa contribution au score. */
export interface LigneExplication {
  readonly libelle: string;
  readonly fait: string;
  /** Contribution au score : « 25,2 pts sur 35 ». La somme des contributions est le score. */
  readonly points: string;
  /** Valeur neutre faute de mesure (Trust Score non calculé). */
  readonly neutre: boolean;
}

const FORMAT_POINTS = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const FORMAT_RAYON = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

function pluriel(nombre: number, singulier: string, plurielForme: string): string {
  return `${nombre} ${nombre > 1 ? plurielForme : singulier}`;
}

function faitMesure(code: string, service: ServiceTrouve): string {
  const detail = service.detail;
  switch (code) {
    case 'DISTANCE': {
      const rayon = `rayon de ${FORMAT_RAYON.format(detail.rayonKm)} km`;
      return service.distanceKm === null ? rayon : `${libelleDistance(service.distanceKm)} (${rayon})`;
    }
    case 'TRUST_SCORE':
      return detail.trustScore === null ? 'pas encore calculé : valeur neutre' : `${detail.trustScore} / 100`;
    case 'DISPONIBILITE':
      return detail.demandesEnCours === 0 ? 'aucune demande en cours' : `${pluriel(detail.demandesEnCours, 'demande', 'demandes')} en cours`;
    case 'HISTORIQUE':
      return detail.collaborations === 0
        ? 'aucune prestation réussie avec vous'
        : `${pluriel(detail.collaborations, 'prestation réussie', 'prestations réussies')} avec vous`;
    default:
      return '';
  }
}

/**
 * Pourquoi ce résultat est classé ainsi : chaque métrique renvoyée par le serveur, le fait qu'elle mesure et sa
 * contribution au score (poids × valeur / 100), dans l'ordre de la formule. Rien n'est recalculé : le score affiché
 * reste celui du serveur.
 */
export function explicationClassement(service: ServiceTrouve): readonly LigneExplication[] {
  return service.detail.metriques.map((m) => ({
    libelle: libelleMetrique(m.code),
    fait: faitMesure(m.code, service),
    points: `${FORMAT_POINTS.format((m.poids * m.valeur) / 100)} pts sur ${m.poids}`,
    neutre: m.statut === 'NEUTRE',
  }));
}

/** Texte comparable : minuscules, sans accents ni espaces superflus. */
function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

/**
 * Affine des résultats déjà reçus par mot-clé (le backend ne cherche pas dans le texte) : chaque mot doit apparaître
 * dans le titre, la description, le nom du prestataire ou le libellé de la catégorie, sans tenir compte de la casse
 * ni des accents. L'ordre du serveur (score de matching) est conservé. Un mot-clé vide rend tous les résultats.
 */
export function filtrerParMotCle(services: readonly ServiceTrouve[], motCle: string): readonly ServiceTrouve[] {
  const mots = normaliser(motCle).split(/\s+/).filter((mot) => mot !== '');
  if (mots.length === 0) {
    return services;
  }
  return services.filter((service) => {
    const texte = normaliser(
      [service.titre, service.description ?? '', service.prestataireNom, presentationCategorie(service.categorie).libelle].join(' '),
    );
    return mots.every((mot) => texte.includes(mot));
  });
}
