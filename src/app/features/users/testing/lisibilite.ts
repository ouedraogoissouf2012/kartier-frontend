import { Rgba, composer, couleurCalculee, ratioContraste } from '../../../core/theme/testing/contraste';

/**
 * Lisibilité d'un élément rendu, telle que Chrome la calcule : son fond effectif est la composition de son fond et de
 * ceux de ses ancêtres (jusqu'au premier opaque), posée sur le fond de page du thème courant (`--k-canvas`).
 */
export function fondEffectif(element: Element): Rgba {
  const couches: Rgba[] = [];
  for (let courant: Element | null = element; courant !== null; courant = courant.parentElement) {
    const couche = couleurCalculee(getComputedStyle(courant).backgroundColor);
    if (couche.a > 0) {
      couches.push(couche);
    }
    if (couche.a === 1) {
      break;
    }
  }
  return couches.reduceRight((dessous, dessus) => composer(dessus, dessous), couleurCalculee('var(--k-canvas)'));
}

/** Contraste WCAG du texte d'un élément sur son fond effectif (transitions coupées : on lit l'état final). */
export function contrasteDe(element: HTMLElement): number {
  element.style.transition = 'none';
  return ratioContraste(couleurCalculee(getComputedStyle(element).color), fondEffectif(element));
}
