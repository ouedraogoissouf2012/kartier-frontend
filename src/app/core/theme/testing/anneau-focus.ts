/**
 * Anneau de focus clavier (`:focus-visible`) d'un élément rendu.
 *
 * Dans le navigateur de test, un `focus()` par script n'active pas toujours `:focus-visible` (Chrome décide selon la
 * dernière modalité d'entrée, et les tests cliquent) : l'état ne peut pas être forcé de façon fiable. On lit donc les
 * règles `:focus-visible` des feuilles du document (styles des composants compris) qui s'appliquent à l'élément ; le
 * rendu au vrai clavier se vérifie en e2e (touche Tab).
 */

/** Valeurs `outline` déclarées par les règles `:focus-visible` qui visent cet élément (règles de premier niveau). */
export function anneauxFocusVisible(element: Element): string[] {
  const anneaux: string[] = [];
  for (const feuille of Array.from(document.styleSheets)) {
    let regles: CSSRuleList;
    try {
      regles = feuille.cssRules;
    } catch {
      continue; // feuille d'une autre origine
    }
    for (const regle of Array.from(regles)) {
      if (!(regle instanceof CSSStyleRule) || !regle.selectorText.includes(':focus-visible')) {
        continue;
      }
      const vise = regle.selectorText.split(',').some((selecteur) => {
        const sansPseudo = selecteur.replace(/:focus-visible/g, '').trim();
        return selecteur.includes(':focus-visible') && sansPseudo !== '' && element.matches(sansPseudo);
      });
      if (vise && regle.style.getPropertyValue('outline') !== '') {
        anneaux.push(regle.style.getPropertyValue('outline').trim());
      }
    }
  }
  return anneaux;
}
