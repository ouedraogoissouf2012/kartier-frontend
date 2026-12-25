/**
 * Aides de test pour vérifier qu'un composant suit réellement le thème : on pose l'attribut que pose ThemeService
 * sur `<html>`, puis on lit les couleurs que Chrome calcule pour les éléments rendus (styles du composant compris).
 */

/** Pose (sombre) ou retire (clair) l'attribut de thème sur `<html>`, exactement comme ThemeService. */
export function appliquerThemeDeTest(sombre: boolean): void {
  if (sombre) {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
}

/** Propriétés de couleur lisibles sur un élément rendu. */
export type ProprieteCouleur = 'color' | 'backgroundColor' | 'borderTopColor' | 'borderLeftColor';

/** Couleur calculée d'un élément (ex. `rgb(247, 244, 240)`). Échoue clairement si l'élément est absent. */
export function couleurDe(racine: ParentNode, selecteur: string, propriete: ProprieteCouleur): string {
  const element = racine.querySelector(selecteur);
  if (element === null) {
    throw new Error(`Élément « ${selecteur} » introuvable dans le rendu.`);
  }
  return getComputedStyle(element)[propriete];
}
