import { NoteRevue, RevueDemande } from '../domain/models/revue-demande.model';
import { SaisieRevue, validerSaisie } from '../domain/models/saisie-revue.model';
import { DemandeEvaluee } from '../presentation/demande-evaluee';

/** Données de test de la revue : des valeurs cohérentes, à compléter selon le cas. */

/** Échéance de référence : 28 décembre 2026 à 14:30 (heure locale). */
export const ECHEANCE = new Date(2026, 11, 28, 14, 30, 0);

export function uneNote(champs: Partial<NoteRevue> = {}): NoteRevue {
  return {
    note: 4,
    commentaire: 'Travail soigné',
    soumiseLe: new Date(2026, 11, 26, 9, 15, 0),
    reveleeLe: ECHEANCE,
    ...champs,
  };
}

export function uneRevue(champs: Partial<RevueDemande> = {}): RevueDemande {
  return {
    demandeId: 'd-1',
    role: 'CLIENT',
    statut: 'A_NOTER',
    echeance: ECHEANCE,
    noteDonnee: null,
    noteRecue: null,
    ...champs,
  };
}

export function uneDemandeEvaluee(champs: Partial<DemandeEvaluee> = {}): DemandeEvaluee {
  return { id: 'd-1', titre: 'Peinture du salon', clientNom: 'Koffi Yao', prestataireNom: 'Awa Koné', ...champs };
}

/** Une saisie valide (seule `validerSaisie` en construit) ; échoue clairement si la saisie ne l'est pas. */
export function uneSaisie(note = 4, commentaire = ''): SaisieRevue {
  const saisie = validerSaisie(note, commentaire);
  if (saisie === null) {
    throw new Error(`Saisie de test invalide : ${note} / « ${commentaire} »`);
  }
  return saisie;
}
