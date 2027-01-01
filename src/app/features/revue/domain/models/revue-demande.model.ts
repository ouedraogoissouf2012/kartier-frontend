/**
 * Revue en double aveugle d'une demande terminée (kartier-backend #59, `RevueResponse`) : client et prestataire se
 * notent l'un l'autre, chacun sans voir la note de l'autre avant sa révélation. Le serveur décide de tout, à son heure
 * (statut, échéance, révélation) : l'application n'en déduit rien.
 */

/** Rôle du lecteur dans la demande (`ParticipantDemande` du backend) : il désigne l'autre partie, celle qu'il note. */
export type RoleRevue = 'CLIENT' | 'PRESTATAIRE';

/**
 * État de la revue pour le lecteur (`StatutRevue` du backend). Il ne dit jamais si l'autre partie a noté tant que sa
 * note n'est pas révélée.
 * - `NON_EVALUABLE` : demande non terminée, ou sans autre participant ;
 * - `A_NOTER` : le lecteur n'a pas noté et l'échéance n'est pas atteinte, que l'autre ait noté ou non ;
 * - `EN_ATTENTE` : le lecteur a noté, l'autre pas encore, l'échéance n'est pas atteinte ;
 * - `REVELEE` : la note de l'autre partie est révélée au lecteur (à la seconde note, ou à l'échéance) ;
 * - `CLOSE` : l'échéance est passée sans note de l'autre partie.
 */
export type StatutRevue = 'NON_EVALUABLE' | 'A_NOTER' | 'EN_ATTENTE' | 'REVELEE' | 'CLOSE';

export const STATUTS_REVUE: readonly StatutRevue[] = ['NON_EVALUABLE', 'A_NOTER', 'EN_ATTENTE', 'REVELEE', 'CLOSE'];

/** Une note de la revue, sans l'identité de son auteur : le lecteur sait qui est l'autre partie. */
export interface NoteRevue {
  /** De 1 à 5. */
  readonly note: number;
  readonly commentaire: string | null;
  readonly soumiseLe: Date;
  /**
   * Instant où la note devient visible de l'autre partie. Pour la note du lecteur encore en attente, c'est l'échéance :
   * un instant à venir.
   */
  readonly reveleeLe: Date;
}

/** La revue telle que le lecteur a le droit de la voir : sa note, toujours ; celle de l'autre, une fois révélée. */
export interface RevueDemande {
  readonly demandeId: string;
  readonly role: RoleRevue;
  readonly statut: StatutRevue;
  /** Fin du délai d'évaluation (clôture de la demande + 72 h, horloge du serveur) ; `null` si elle n'est pas terminée. */
  readonly echeance: Date | null;
  /** La note du lecteur, s'il a noté. */
  readonly noteDonnee: NoteRevue | null;
  /** La note de l'autre partie, seulement une fois révélée au lecteur. */
  readonly noteRecue: NoteRevue | null;
}

/** Le serveur accepte-t-il une note du lecteur ? */
export function peutNoter(revue: RevueDemande): boolean {
  return revue.statut === 'A_NOTER';
}

/**
 * L'évaluation d'une demande s'ouvre depuis la liste une fois la demande terminée : seule une demande TERMINEE est
 * évaluable (`RevueDemande.soumettre` du backend). Ce qu'elle montre (noter, attente, notes révélées) vient du serveur,
 * lu à l'ouverture.
 */
export function evaluationOuverte(statutDemande: string): boolean {
  return statutDemande === 'TERMINEE';
}
