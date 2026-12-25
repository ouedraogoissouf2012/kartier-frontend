/**
 * Couleurs calculées par le navigateur et contraste WCAG 2.x, pour vérifier la lisibilité des jetons dans chaque thème.
 *
 * Une propriété personnalisée renvoie le texte déclaré (`#FFFFFF`, `rgba(…)`, `var(…)`) : pour comparer des couleurs,
 * on la fait donc résoudre par Chrome sur une sonde, qui renvoie toujours `rgb(r, g, b)` ou `rgba(r, g, b, a)`.
 */

/** Couleur sRGB, canaux 0-255, opacité 0-1. */
export interface Rgba {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

/**
 * Couleur que Chrome calcule pour `valeurCss` (ex. `var(--k-card)`) avec le thème actuellement posé sur `<html>`.
 * Lève une erreur si la valeur n'est pas une couleur valide : un jeton absent ne doit pas passer pour du noir.
 */
export function couleurCalculee(valeurCss: string): Rgba {
  // Un `var(--jeton-absent)` est invalide au moment du calcul : la propriété est alors HÉRITÉE. Le parent porte une
  // couleur sentinelle pour détecter ce cas, au lieu de lire silencieusement la couleur du <body>.
  const sentinelle = 'rgb(1, 2, 3)';
  const parent = document.createElement('div');
  const sonde = document.createElement('span');
  parent.style.setProperty('color', sentinelle);
  parent.appendChild(sonde);
  document.body.appendChild(parent);
  try {
    sonde.style.setProperty('color', valeurCss);
    const calculee = getComputedStyle(sonde).color;
    if (sonde.style.getPropertyValue('color') === '' || calculee === sentinelle) {
      throw new Error(`« ${valeurCss} » n'est pas une couleur valide (jeton absent ?).`);
    }
    return analyser(calculee, valeurCss);
  } finally {
    parent.remove();
  }
}

/** Couleur calculée sous forme de chaîne normalisée par Chrome, pratique pour les comparaisons exactes. */
export function couleurCalculeeTexte(valeurCss: string): string {
  const { r, g, b, a } = couleurCalculee(valeurCss);
  return a === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a})`;
}

function analyser(calculee: string, source: string): Rgba {
  const correspondance = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(calculee);
  if (correspondance === null) {
    throw new Error(`Couleur calculée inattendue pour « ${source} » : ${calculee}`);
  }
  const [, r, g, b, a] = correspondance;
  return { r: Number(r), g: Number(g), b: Number(b), a: a === undefined ? 1 : Number(a) };
}

/** Compose `dessus` (éventuellement translucide) sur `dessous` (opaque), comme le fait le navigateur. */
export function composer(dessus: Rgba, dessous: Rgba): Rgba {
  const melange = (haut: number, bas: number): number => Math.round(haut * dessus.a + bas * (1 - dessus.a));
  return { r: melange(dessus.r, dessous.r), g: melange(dessus.g, dessous.g), b: melange(dessus.b, dessous.b), a: 1 };
}

/** Luminance relative WCAG 2.x d'une couleur opaque. */
export function luminance({ r, g, b }: Rgba): number {
  const lineaire = (canal: number): number => {
    const c = canal / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lineaire(r) + 0.7152 * lineaire(g) + 0.0722 * lineaire(b);
}

/** Ratio de contraste WCAG entre un texte et son fond, tous deux opaques (de 1 à 21). */
export function ratioContraste(texte: Rgba, fond: Rgba): number {
  const [clair, sombre] = [luminance(texte), luminance(fond)].sort((x, y) => y - x);
  return (clair + 0.05) / (sombre + 0.05);
}
