/**
 * Saisie d'une note de revue, contrôlée avec les règles du serveur (kartier-backend : `RevueDemande.valider` et
 * `SubmitEvaluationRequest`). Le serveur reste l'arbitre (400) : ces règles évitent seulement d'envoyer une saisie
 * qu'il refuserait. Mêmes règles que le client mobile (`SaisieRevue`, kartier-mobile #50).
 */

export const NOTE_MIN = 1;
export const NOTE_MAX = 5;
export const COMMENTAIRE_LONGUEUR_MAX = 500;

/** Les notes proposées, de la plus basse à la plus haute. */
export const NOTES_POSSIBLES: readonly number[] = Array.from({ length: NOTE_MAX - NOTE_MIN + 1 }, (_, rang) => NOTE_MIN + rang);

/** Pourquoi une saisie ne peut pas être envoyée. */
export type ErreurSaisieRevue = 'NOTE_ABSENTE' | 'NOTE_HORS_BORNES' | 'COMMENTAIRE_TROP_LONG';

declare const saisieValidee: unique symbol;

/**
 * Note et commentaire prêts à l'envoi. Seul {@link validerSaisie} en construit, et seulement d'une saisie conforme :
 * une saisie invalide ne peut pas atteindre le port (le type l'interdit).
 */
export interface SaisieRevue {
  readonly note: number;
  /** Sans ses espaces de bord ; `null` si la saisie est vide. */
  readonly commentaire: string | null;
  readonly [saisieValidee]: true;
}

export function erreurNote(note: number | null | undefined): ErreurSaisieRevue | null {
  if (note === null || note === undefined) {
    return 'NOTE_ABSENTE';
  }
  return Number.isInteger(note) && note >= NOTE_MIN && note <= NOTE_MAX ? null : 'NOTE_HORS_BORNES';
}

/**
 * Longueur du commentaire tel qu'il part au serveur : sans ses espaces de bord. Le serveur mesure le texte reçu (unités
 * UTF-16, comme `String.length()` en Java), avant de le nettoyer à son tour.
 */
export function longueurEnvoyee(commentaire: string): number {
  return commentaire.trim().length;
}

export function erreurCommentaire(commentaire: string): ErreurSaisieRevue | null {
  return longueurEnvoyee(commentaire) > COMMENTAIRE_LONGUEUR_MAX ? 'COMMENTAIRE_TROP_LONG' : null;
}

/** La saisie à envoyer, ou `null` si la note ou le commentaire enfreignent une règle. */
export function validerSaisie(note: number | null | undefined, commentaire: string): SaisieRevue | null {
  if (erreurNote(note) !== null || erreurCommentaire(commentaire) !== null) {
    return null;
  }
  const texte = commentaire.trim();
  return { note: note as number, commentaire: texte === '' ? null : texte } as SaisieRevue;
}
