import { instantServeur } from '../../../../shared/format/date-serveur';
import { NoteRevue, RevueDemande, RoleRevue, STATUTS_REVUE, StatutRevue } from '../../domain/models/revue-demande.model';
import { NOTE_MAX, NOTE_MIN, SaisieRevue } from '../../domain/models/saisie-revue.model';

/**
 * Contrat JSON de la revue (kartier-backend, `RevueResponse` de `GET` et `POST /demandes/{id}/review`) et sa traduction
 * en modèle du domaine.
 *
 * La réponse est VALIDÉE plutôt que transtypée : une revue n'est jamais inventée ni complétée par défaut. Un statut ou un
 * rôle inconnu, une date illisible, une note hors de 1 à 5, une revue d'une autre demande, ou une combinaison que le
 * serveur ne produit pas (« à noter » avec une note déjà donnée, « révélée » sans note reçue…) lèvent une erreur :
 * l'écran proposerait sinon une action que le serveur refuserait, ou un état qu'il ne décrit pas. Seule tolérance : un
 * champ inconnu (ajouté plus tard au serveur) est ignoré. Mêmes règles que le client mobile (`RevueDemandeModel`).
 */

/** `RevueResponse.NoteResponse`. */
export interface NoteRevueApi {
  note: number;
  commentaire?: string | null;
  soumiseLe: string;
  reveleeLe: string;
}

/** `RevueResponse`. */
export interface RevueApi {
  demandeId: string;
  role: string;
  statut: string;
  echeance?: string | null;
  noteDonnee?: NoteRevueApi | null;
  noteRecue?: NoteRevueApi | null;
}

/** Corps de `POST /demandes/{id}/review` (`SubmitEvaluationRequest`) : ni évaluateur ni évalué, le serveur les déduit. */
export interface NoterRevueApi {
  note: number;
  commentaire?: string;
}

export function versCorpsNotation(saisie: SaisieRevue): NoterRevueApi {
  return saisie.commentaire === null ? { note: saisie.note } : { note: saisie.note, commentaire: saisie.commentaire };
}

/**
 * Revue du serveur pour la demande `demandeIdAttendu`.
 * @throws Error si la réponse n'est pas une revue cohérente de cette demande
 */
export function versRevueDemande(corps: unknown, demandeIdAttendu: string): RevueDemande {
  if (!estObjet(corps)) {
    throw new Error('Revue : objet JSON attendu');
  }
  const demandeId = corps['demandeId'];
  if (typeof demandeId !== 'string' || demandeId !== demandeIdAttendu) {
    throw new Error(`Revue : demande ${String(demandeId)} reçue au lieu de ${demandeIdAttendu}`);
  }
  const echeance = corps['echeance'];
  const revue: RevueDemande = {
    demandeId,
    role: role(corps['role']),
    statut: statut(corps['statut']),
    echeance: echeance === null || echeance === undefined ? null : date(echeance, 'échéance'),
    noteDonnee: noteRevue(corps['noteDonnee'], 'note donnée'),
    noteRecue: noteRevue(corps['noteRecue'], 'note reçue'),
  };
  verifierCoherence(revue);
  return revue;
}

function role(brut: unknown): RoleRevue {
  if (brut === 'CLIENT' || brut === 'PRESTATAIRE') {
    return brut;
  }
  throw new Error(`Revue : rôle inconnu : ${String(brut)}`);
}

function statut(brut: unknown): StatutRevue {
  const connu = STATUTS_REVUE.find((s) => s === brut);
  if (connu === undefined) {
    throw new Error(`Revue : statut inconnu : ${String(brut)}`);
  }
  return connu;
}

function noteRevue(brut: unknown, nom: string): NoteRevue | null {
  if (brut === null || brut === undefined) {
    return null;
  }
  if (!estObjet(brut)) {
    throw new Error(`Revue : ${nom} : objet JSON attendu`);
  }
  const note = brut['note'];
  if (typeof note !== 'number' || !Number.isInteger(note) || note < NOTE_MIN || note > NOTE_MAX) {
    throw new Error(`Revue : ${nom} : note de ${NOTE_MIN} à ${NOTE_MAX} attendue, reçu ${String(note)}`);
  }
  const commentaire = brut['commentaire'];
  if (commentaire !== null && commentaire !== undefined && typeof commentaire !== 'string') {
    throw new Error(`Revue : ${nom} : commentaire texte attendu`);
  }
  return {
    note,
    commentaire: typeof commentaire === 'string' && commentaire.trim() !== '' ? commentaire : null,
    soumiseLe: date(brut['soumiseLe'], `${nom}, soumission`),
    reveleeLe: date(brut['reveleeLe'], `${nom}, révélation`),
  };
}

function date(brut: unknown, nom: string): Date {
  const instant = typeof brut === 'string' ? instantServeur(brut) : null;
  if (instant === null) {
    throw new Error(`Revue : ${nom} : date du serveur illisible : ${String(brut)}`);
  }
  return instant;
}

/**
 * Combinaisons produites par le serveur (`RevueDemande.vuePour`) : toute revue évaluable a une échéance ; une note reçue
 * n'existe qu'une fois révélée ; « à noter » exclut une note donnée, « en attente » l'exige.
 */
function verifierCoherence(revue: RevueDemande): void {
  const { statut: s } = revue;
  if (s !== 'NON_EVALUABLE' && revue.echeance === null) {
    throw new Error(`Revue ${s} sans échéance`);
  }
  if ((revue.noteRecue !== null) !== (s === 'REVELEE')) {
    throw new Error(`Revue ${s} ${revue.noteRecue === null ? 'sans' : 'avec une'} note reçue`);
  }
  if (s === 'A_NOTER' && revue.noteDonnee !== null) {
    throw new Error('Revue à noter avec une note déjà donnée');
  }
  if (s === 'EN_ATTENTE' && revue.noteDonnee === null) {
    throw new Error('Revue en attente sans note donnée');
  }
}

function estObjet(valeur: unknown): valeur is Record<string, unknown> {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}
