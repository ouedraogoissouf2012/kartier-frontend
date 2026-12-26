import { CategorieService } from '../../../../shared/categories/categorie-service';

/** Un service publié par le prestataire (`PrestataireProfileResponse.ServiceItem`). */
export interface ServicePrestataire {
  readonly id: string;
  /** Code de catégorie ; une catégorie inconnue reste affichable (voir `presentationCategorie`). */
  readonly categorie: CategorieService | string;
  readonly titre: string;
  readonly description: string | null;
  /** Tarif horaire en francs CFA ; `null` = à discuter. */
  readonly tarif: number | null;
  readonly disponible: boolean;
}

/** Une évaluation reçue et déjà révélée (double aveugle, backend #7). */
export interface EvaluationRecue {
  readonly id: string;
  readonly evaluateurNom: string;
  readonly note: number;
  readonly commentaire: string | null;
  readonly createdAt: string;
}

/** Profil du prestataire connecté (`GET /users/me`, `PrestataireProfileResponse`). */
export interface ProfilPrestataire {
  readonly id: string;
  readonly nom: string;
  readonly email: string;
  readonly telephone: string | null;
  readonly photoUrl: string | null;
  readonly quartierNom: string | null;
  /** Moyenne des notes révélées, de 1 à 5 ; `null` sans évaluation. */
  readonly noteMoyenne: number | null;
  readonly nbEvaluations: number;
  readonly services: readonly ServicePrestataire[];
  readonly evaluations: readonly EvaluationRecue[];
}

/**
 * Champs modifiables du profil (`PUT /users/me`, `UpdateProfileRequest`). Le backend garde la valeur existante d'un
 * champ `null` (`UpdateProfileService`) : pour effacer le téléphone ou la photo, on envoie donc la chaîne vide.
 */
export interface MiseAJourProfil {
  readonly nom: string;
  readonly telephone: string;
  readonly photoUrl: string;
}

/**
 * Statistiques d'activité fiables du prestataire (`GET /users/me/stats`).
 *
 * Seuls le total et les prestations terminées sont repris : `demandesAcceptees`, `demandesRefusees` et
 * `tauxAcceptation` comptent des statuts qui n'existent pas (« ACCEPTEE », « REFUSEE ») et sont faux tant que le
 * backend #27 n'est pas corrigé. Ils ne sont pas affichés plutôt que de l'être faux.
 */
export interface StatistiquesPrestataire {
  readonly totalDemandes: number;
  readonly demandesTerminees: number;
}

/** Nouveau service à publier (`POST /services`, `CreateServiceRequest`). */
export interface NouveauService {
  readonly categorie: CategorieService;
  readonly titre: string;
  readonly description: string | null;
  readonly tarif: number | null;
}

/** Contraintes du backend (`UpdateProfileRequest`, `CreateServiceRequest`), reprises par les formulaires. */
export const CONTRAINTES = {
  nomMin: 2,
  nomMax: 100,
  telephoneMax: 20,
  photoUrlMax: 500,
  titreMin: 3,
  titreMax: 150,
  descriptionMax: 1000,
} as const;
