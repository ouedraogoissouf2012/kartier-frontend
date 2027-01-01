import { NotificationRecue } from '../domain/models/notification-recue.model';

/** Une notification et son horodatage tel qu'affiché dans sa rubrique. */
export interface NotificationDatee {
  readonly notification: NotificationRecue;
  /** « 14:05 » aujourd'hui et hier, « Mercredi, 14:05 » cette semaine, « 1er décembre, 09:00 » au-delà (l'année est portée par la rubrique). */
  readonly horodatage: string;
  /** Même instant, lisible par la machine (attribut `datetime` d'un `<time>`), à l'heure locale : `2026-12-26T14:05`. */
  readonly datetime: string;
}

/** Une rubrique de la liste (« Aujourd’hui », « Hier », « Cette semaine », un mois) et ses notifications. */
export interface GroupeNotifications {
  readonly libelle: string;
  readonly elements: readonly NotificationDatee[];
}

/**
 * Range les notifications par jour civil du navigateur, à la date `maintenant` (même règle que
 * `regroupement_notifications.dart` du client mobile) : « Aujourd’hui », « Hier », « Cette semaine » (depuis le lundi,
 * convention française), puis un groupe par mois (« Décembre », « Décembre 2025 » pour une autre année).
 *
 * Les notifications sont triées de la plus récente à la plus ancienne, sans se fier à l'ordre reçu (à instant égal,
 * l'ordre reçu est gardé). Une date à venir (horloge du serveur en avance) est rangée dans « Aujourd’hui ». Les jours
 * sont comparés en dates civiles, jamais en durées de 24 h : un passage à l'heure d'été ne déplace aucune notification.
 */
export function regrouperParJour(
  notifications: readonly NotificationRecue[],
  maintenant: Date,
): readonly GroupeNotifications[] {
  const triees = notifications
    .map((notification, rang) => ({ notification, rang }))
    .sort((a, b) => b.notification.recueLe.getTime() - a.notification.recueLe.getTime() || a.rang - b.rang);

  // Triées, les notifications d'une même rubrique se suivent : une rubrique s'ouvre à chaque changement de libellé.
  const rubriques: { libelle: string; elements: NotificationDatee[] }[] = [];
  for (const { notification } of triees) {
    const { libelle, horodatage } = rubrique(notification.recueLe, maintenant);
    const derniere = rubriques[rubriques.length - 1];
    const element: NotificationDatee = { notification, horodatage, datetime: datetime(notification.recueLe) };
    if (derniere?.libelle === libelle) {
      derniere.elements.push(element);
    } else {
      rubriques.push({ libelle, elements: [element] });
    }
  }
  return rubriques;
}

/** Libellé de la rubrique et horodatage d'une notification reçue à `date`. */
function rubrique(date: Date, maintenant: Date): { libelle: string; horodatage: string } {
  const heure = heureMinute(date);
  const joursEcoules = Math.round((jourCivil(maintenant) - jourCivil(date)) / JOUR_MS);
  if (joursEcoules <= 0) {
    return { libelle: 'Aujourd’hui', horodatage: heure };
  }
  if (joursEcoules === 1) {
    return { libelle: 'Hier', horodatage: heure };
  }
  // Le lundi de cette semaine est à `jourIso(maintenant) - 1` jours (1 le lundi, 7 le dimanche).
  if (joursEcoules < jourIso(maintenant)) {
    return { libelle: 'Cette semaine', horodatage: `${JOURS[jourIso(date) - 1]}, ${heure}` };
  }
  const mois = MOIS[date.getMonth()];
  const nomDuMois = mois.charAt(0).toUpperCase() + mois.slice(1);
  const libelle = date.getFullYear() === maintenant.getFullYear() ? nomDuMois : `${nomDuMois} ${date.getFullYear()}`;
  const jour = date.getDate() === 1 ? '1er' : String(date.getDate());
  return { libelle, horodatage: `${jour} ${mois}, ${heure}` };
}

const JOUR_MS = 86_400_000;

/** Date civile seule, comptée en UTC pour que la différence de deux dates fasse des jours entiers. */
function jourCivil(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Jour de la semaine, 1 le lundi … 7 le dimanche (`getDay` donne 0 le dimanche). */
function jourIso(date: Date): number {
  return ((date.getDay() + 6) % 7) + 1;
}

function deuxChiffres(nombre: number): string {
  return String(nombre).padStart(2, '0');
}

function heureMinute(date: Date): string {
  return `${deuxChiffres(date.getHours())}:${deuxChiffres(date.getMinutes())}`;
}

function datetime(date: Date): string {
  return `${date.getFullYear()}-${deuxChiffres(date.getMonth() + 1)}-${deuxChiffres(date.getDate())}T${heureMinute(date)}`;
}

const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'] as const;

const MOIS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
] as const;
