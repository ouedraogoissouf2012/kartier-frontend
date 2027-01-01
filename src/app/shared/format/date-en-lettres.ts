const MOIS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
] as const;

/**
 * Instant écrit en toutes lettres, à l'heure locale du navigateur : « 28 décembre à 14:30 », avec « 1er » pour le
 * premier du mois, et l'année seulement si ce n'est pas celle de `maintenant` (« 2 janvier 2027 à 09:00 »).
 *
 * Écrit à la main plutôt que par `Intl.DateTimeFormat`, dont le séparateur (« à », « , ») varie selon la version des
 * données de langue du navigateur ; même format que le client mobile (`LibellesRevue.instant`).
 */
export function dateEnLettres(instant: Date, maintenant: Date): string {
  const jour = instant.getDate() === 1 ? '1er' : String(instant.getDate());
  const annee = instant.getFullYear() === maintenant.getFullYear() ? '' : ` ${instant.getFullYear()}`;
  const heure = `${deuxChiffres(instant.getHours())}:${deuxChiffres(instant.getMinutes())}`;
  return `${jour} ${MOIS[instant.getMonth()]}${annee} à ${heure}`;
}

function deuxChiffres(valeur: number): string {
  return String(valeur).padStart(2, '0');
}
