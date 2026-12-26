/**
 * Dates de l'API. Le backend envoie des `LocalDateTime` Java en ISO 8601 SANS fuseau (« 2026-12-20T10:30:00 », avec
 * éventuellement des fractions de seconde) : c'est l'heure locale de son horloge. On les lit comme une heure locale du
 * navigateur, ce que fait aussi `DatePipe` à l'affichage : comparaison et affichage restent cohérents.
 */
const DATE_LOCALE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?$/;

/** Instant représenté par une date du serveur ; `null` si le texte n'est pas une date-heure ISO 8601 lisible. */
export function instantServeur(texte: string): Date | null {
  const morceaux = DATE_LOCALE.exec(texte);
  if (morceaux === null) {
    return null;
  }
  const [, annee, mois, jour, heure, minute, seconde, fraction] = morceaux;
  const millisecondes = fraction === undefined ? 0 : Number(fraction.padEnd(3, '0').slice(0, 3));
  const instant = new Date(
    Number(annee), Number(mois) - 1, Number(jour), Number(heure), Number(minute), Number(seconde ?? 0), millisecondes,
  );
  // Rejette une date impossible (31 février…) que `Date` aurait reportée silencieusement au mois suivant.
  return instant.getMonth() === Number(mois) - 1 && instant.getDate() === Number(jour) ? instant : null;
}
