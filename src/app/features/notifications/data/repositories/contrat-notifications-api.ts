import { instantServeur } from '../../../../shared/format/date-serveur';
import { NotificationRecue } from '../../domain/models/notification-recue.model';

/**
 * Contrats JSON de `NotificationController` (kartier-backend, branche main) et leur traduction en modèles du domaine.
 *
 * Le décodage est STRICT, comme `NotificationRecueModel` du client mobile : une notification n'est jamais inventée ni
 * complétée par défaut (un « lue » absent n'est pas deviné). Toute anomalie lève une {@link ContratNotificationsInvalide},
 * que l'adaptateur HTTP traduit en échec : une boîte illisible est présentée comme un échec, jamais comme une boîte vide.
 * Seule tolérance : un champ inconnu (un type de notification ajouté plus tard au serveur, backend #87) est ignoré.
 */

/** `NotificationResponse` (`GET /notifications`) : `createdAt` est un `LocalDateTime`, sans fuseau. */
export interface NotificationApi {
  id: string;
  titre: string;
  message: string;
  lue: boolean;
  createdAt: string;
}

/** Corps de `GET /notifications/count`. */
export interface CompteurNonLuesApi {
  nonLues: number;
}

/** Réponse du serveur qui ne respecte pas le contrat. */
export class ContratNotificationsInvalide extends Error {
  constructor(detail: string) {
    super(`Notifications illisibles : ${detail}`);
    this.name = 'ContratNotificationsInvalide';
  }
}

/** Boîte de réception (`GET /notifications`), dans l'ordre du serveur. */
export function versBoite(corps: unknown): readonly NotificationRecue[] {
  if (!Array.isArray(corps)) {
    throw new ContratNotificationsInvalide('liste attendue');
  }
  const notifications = corps.map(versNotification);
  const identifiants = new Set<string>();
  for (const { id } of notifications) {
    if (identifiants.has(id)) {
      throw new ContratNotificationsInvalide(`notification ${id} présente deux fois`);
    }
    identifiants.add(id);
  }
  return notifications;
}

/** Nombre de non lues (`GET /notifications/count`) : un entier positif ou nul. */
export function versNombreNonLues(corps: unknown): number {
  if (!estObjet(corps)) {
    throw new ContratNotificationsInvalide('compteur : objet attendu');
  }
  const nonLues = corps['nonLues'];
  if (typeof nonLues !== 'number' || !Number.isSafeInteger(nonLues) || nonLues < 0) {
    throw new ContratNotificationsInvalide(`nonLues : entier positif ou nul attendu, reçu ${String(nonLues)}`);
  }
  return nonLues;
}

function versNotification(element: unknown): NotificationRecue {
  if (!estObjet(element)) {
    throw new ContratNotificationsInvalide('notification : objet attendu');
  }
  const id = element['id'];
  if (typeof id !== 'string' || id === '') {
    throw new ContratNotificationsInvalide(`identifiant de notification invalide : ${String(id)}`);
  }
  // Champs nommés seulement : rien d'autre que le contrat n'entre dans le domaine.
  return {
    id,
    titre: texte(element['titre'], `titre de ${id}`),
    message: texte(element['message'], `message de ${id}`),
    lue: booleen(element['lue'], `« lue » de ${id}`),
    recueLe: date(element['createdAt'], `date de ${id}`),
  };
}

function estObjet(valeur: unknown): valeur is Record<string, unknown> {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

function texte(brut: unknown, nom: string): string {
  if (typeof brut !== 'string') {
    throw new ContratNotificationsInvalide(`${nom} : texte attendu, reçu ${String(brut)}`);
  }
  return brut;
}

function booleen(brut: unknown, nom: string): boolean {
  if (typeof brut !== 'boolean') {
    throw new ContratNotificationsInvalide(`${nom} : booléen attendu, reçu ${String(brut)}`);
  }
  return brut;
}

function date(brut: unknown, nom: string): Date {
  const instant = typeof brut === 'string' ? instantServeur(brut) : null;
  if (instant === null) {
    throw new ContratNotificationsInvalide(`${nom} : date-heure ISO 8601 attendue, reçu ${String(brut)}`);
  }
  return instant;
}
