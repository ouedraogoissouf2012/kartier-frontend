import { RoleRevue } from '../domain/models/revue-demande.model';

/**
 * Ce que la boîte d'évaluation montre de la demande évaluée, tel que la liste des demandes le connaît (il n'existe pas
 * de lecture d'une demande seule). Les noms ne servent qu'à l'affichage : l'évalué est choisi par le serveur.
 */
export interface DemandeEvaluee {
  readonly id: string;
  readonly titre: string;
  readonly clientNom: string | null;
  readonly prestataireNom: string | null;
}

/** Nom de l'autre partie pour un lecteur de rôle `role` (le rôle vient du serveur) ; `null` s'il est inconnu. */
export function nomAutrePartie(demande: DemandeEvaluee, role: RoleRevue): string | null {
  const nom = role === 'CLIENT' ? demande.prestataireNom : demande.clientNom;
  const propre = nom?.trim() ?? '';
  return propre === '' ? null : propre;
}
