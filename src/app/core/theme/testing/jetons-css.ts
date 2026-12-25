/**
 * Lecture des jetons CSS du design system tels que le NAVIGATEUR les calcule.
 *
 * Les tests Karma tournent dans un vrai Chrome (ChromeHeadless), pas dans JSDOM, et la cible `test`
 * d'angular.json charge `src/styles.scss` : `getComputedStyle(document.documentElement)` renvoie donc les
 * valeurs RÉELLES de la feuille de style compilée, alias `var(...)` résolus. Un jeton absent de la feuille
 * renvoie la chaîne vide, ce qui fait échouer la comparaison.
 */

/** Nom d'une propriété personnalisée du design system Kartier. */
export type JetonKartier = `--k-${string}`;

/** Ligne d'une table de référence : jeton, valeur attendue (couleur hexadécimale), raison d'être du jeton. */
export type JetonAttendu = readonly [jeton: JetonKartier, valeur: string, role: string];

/**
 * Valeur calculée d'un jeton sur `<html>`, sans espaces de bord et en majuscules : la casse d'une couleur
 * hexadécimale ne change pas la couleur, elle ne doit donc pas faire échouer un test.
 *
 * Refuse de lire un jeton posé en ligne sur `<html>` : la valeur lue serait alors celle du test et non celle
 * de la feuille de style, et le test deviendrait tautologique.
 */
export function lireJeton(jeton: JetonKartier): string {
  const racine = document.documentElement;
  const surchargeEnLigne = racine.style.getPropertyValue(jeton);
  if (surchargeEnLigne !== '') {
    throw new Error(
      `${jeton} est posé en ligne sur <html> (« ${surchargeEnLigne} ») : la valeur de styles.scss serait masquée.`,
    );
  }
  return getComputedStyle(racine).getPropertyValue(jeton).trim().toUpperCase();
}
