import { instantServeur } from '../../../../shared/format/date-serveur';
import { DemandeClient } from './demande-client.model';

/** Un avis d'un prestataire sur le client, déjà révélé (revue en double aveugle, backend #7). */
export interface AvisRecu {
  readonly id: string;
  readonly evaluateurNom: string;
  /** Note de 1 à 5. */
  readonly note: number;
  readonly commentaire: string | null;
  readonly createdAt: string;
}

/**
 * Profil du client connecté (`GET /users/me`). Le backend renvoie le même contrat pour tous les rôles
 * (`PrestataireProfileResponse`) ; seuls les champs qui ont un sens pour un client sont repris. Les avis et la note
 * ne comptent que les évaluations révélées : une note encore cachée par le double aveugle n'y figure pas.
 */
export interface ProfilClient {
  readonly id: string;
  readonly nom: string;
  readonly email: string;
  readonly telephone: string | null;
  readonly photoUrl: string | null;
  /** Quartier de rattachement, en lecture seule (aucun endpoint ne liste les quartiers pour le choisir). */
  readonly quartierNom: string | null;
  /** Moyenne des notes révélées, de 1 à 5 ; `null` sans avis. */
  readonly noteMoyenne: number | null;
  readonly nbEvaluations: number;
  readonly avis: readonly AvisRecu[];
}

/**
 * Champs modifiables (`PUT /users/me`, `UpdateProfileRequest`). Le backend garde la valeur existante d'un champ
 * `null` : pour effacer le téléphone, on envoie la chaîne vide. L'adresse électronique n'est pas modifiable.
 */
export interface MiseAJourProfilClient {
  readonly nom: string;
  readonly telephone: string;
}

/** Contraintes du backend (`UpdateProfileRequest`), reprises par le formulaire. */
export const CONTRAINTES_PROFIL = { nomMin: 2, nomMax: 100, telephoneMax: 20 } as const;

/** Bilan des demandes du client, par grande étape. */
export interface BilanDemandes {
  readonly total: number;
  /** En attente d'une réponse ou en cours (OUVERTE, EN_COURS). */
  readonly actives: number;
  readonly terminees: number;
  readonly annulees: number;
}

export function bilanDemandes(demandes: readonly DemandeClient[]): BilanDemandes {
  let actives = 0;
  let terminees = 0;
  let annulees = 0;
  for (const d of demandes) {
    if (d.statut === 'OUVERTE' || d.statut === 'EN_COURS') {
      actives += 1;
    } else if (d.statut === 'TERMINEE') {
      terminees += 1;
    } else if (d.statut === 'ANNULEE') {
      annulees += 1;
    }
  }
  return { total: demandes.length, actives, terminees, annulees };
}

/** Nombre de demandes closes montrées dans l'historique du profil. */
export const HISTORIQUE_MAX = 5;

/**
 * Historique : les demandes closes (terminées ou annulées), de la plus récemment close à la plus ancienne. La date de
 * clôture est le dernier changement de statut (`updatedAt`), à défaut la date d'envoi.
 */
export function demandesCloses(demandes: readonly DemandeClient[], limite: number = HISTORIQUE_MAX): readonly DemandeClient[] {
  const instant = (d: DemandeClient): number => {
    const date = d.updatedAt ?? d.createdAt;
    return (date === null ? null : instantServeur(date))?.getTime() ?? Number.NEGATIVE_INFINITY;
  };
  return demandes
    .filter((d) => d.statut === 'TERMINEE' || d.statut === 'ANNULEE')
    .map((demande, rang) => ({ demande, rang, t: instant(demande) }))
    .sort((a, b) => (a.t === b.t ? a.rang - b.rang : b.t > a.t ? 1 : -1))
    .slice(0, limite)
    .map(({ demande }) => demande);
}
