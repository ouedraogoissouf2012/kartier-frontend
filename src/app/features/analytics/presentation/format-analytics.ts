import { Mois } from '../domain/models/mois.model';

/**
 * Formats communs aux pages de statistiques d'administration : nombres, taux, dates et mois en français. L'application
 * n'a pas de `LOCALE_ID` fr : `Intl` explicite. Les dates sont des heures locales du serveur (lues sans fuseau).
 */

const NOMBRE = new Intl.NumberFormat('fr-FR');
const UNE_DECIMALE = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const MOIS_LONG = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });

/** Espace fine insécable : « 50,0 % » ne se coupe jamais entre le nombre et son unité. */
const ESPACE_FINE = '\u202f';

export function formatNombre(nombre: number): string {
  return NOMBRE.format(nombre);
}

/** Taux en %, au dixième : « 50,0 % ». */
export function formatTaux(taux: number): string {
  return `${UNE_DECIMALE.format(taux)}${ESPACE_FINE}%`;
}

/** « 05/01/2026 ». */
export function jour(date: Date): string {
  return `${deux(date.getDate())}/${deux(date.getMonth() + 1)}/${date.getFullYear()}`;
}

/** « 09:07 ». */
export function heure(date: Date): string {
  return `${deux(date.getHours())}:${deux(date.getMinutes())}`;
}

/** « 05/01/2026 à 09:07 ». */
export function dateHeure(date: Date): string {
  return `${jour(date)} à ${heure(date)}`;
}

/** Date du calcul et prochaine mise à jour possible (le serveur sert ce calcul depuis son cache jusque-là). */
export function texteFraicheur(calculeLe: Date, valableJusqua: Date): string {
  const prochaine = jour(calculeLe) === jour(valableJusqua) ? `à ${heure(valableJusqua)}` : `le ${dateHeure(valableJusqua)}`;
  return `Calculée le ${dateHeure(calculeLe)} · mise à jour au plus tôt ${prochaine}`;
}

/** « janvier 2026 ». */
export function libelleMois(mois: Mois): string {
  return MOIS_LONG.format(new Date(mois.annee, mois.numero - 1, 1));
}

/** « de janvier 2026 », « d’août 2026 » (élision devant avril, août et octobre). */
export function libelleMoisDe(mois: Mois): string {
  const libelle = libelleMois(mois);
  return /^[aeiouéèêâàîôû]/i.test(libelle) ? `d’${libelle}` : `de ${libelle}`;
}

export function majuscule(texte: string): string {
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

/**
 * Ce que le motif d'un refus ajoute à l'en-tête que la page écrit déjà : sans cet en-tête s'il le répète (le 403
 * générique du serveur dit seulement « Accès refusé »), avec une minuscule initiale ; `null` s'il ne reste rien.
 */
export function precisionMotif(motif: string | null, entete: string): string | null {
  if (motif === null) {
    return null;
  }
  const echappe = entete.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const reste = motif.trim().replace(new RegExp(`^${echappe}\\s*[:.!]?\\s*`, 'i'), '').trim();
  return reste === '' ? null : reste.charAt(0).toLowerCase() + reste.slice(1);
}

function deux(nombre: number): string {
  return String(nombre).padStart(2, '0');
}
