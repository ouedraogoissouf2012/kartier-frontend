/**
 * Vraies images pour les tests de préparation de la pièce (#9) : dessinées par le canvas de Chrome, puis munies d'un
 * segment EXIF (APP1) comme celui d'un appareil photo : orientation, fabricant et position GPS. Les tests vérifient au
 * pixel et à l'octet ce que le préparateur en fait.
 */

/** Fabricant inscrit dans l'EXIF de test : sa présence dans un fichier prouve que les métadonnées ont survécu. */
export const APPAREIL_DE_TEST = 'KartierTestCam';

export type Dessin = (contexte: CanvasRenderingContext2D, largeur: number, hauteur: number) => void;

/** Moitié gauche rouge, moitié droite bleue : repère d'orientation. */
export const GAUCHE_ROUGE_DROITE_BLEUE: Dessin = (c, largeur, hauteur) => {
  c.fillStyle = 'rgb(255, 0, 0)';
  c.fillRect(0, 0, largeur / 2, hauteur);
  c.fillStyle = 'rgb(0, 0, 255)';
  c.fillRect(largeur / 2, 0, largeur / 2, hauteur);
};

export interface OptionsExif {
  /** Orientation EXIF (1 à 8) ; 6 = tourner de 90° dans le sens horaire pour afficher. */
  readonly orientation?: number;
}

export async function imageCanvas(largeur: number, hauteur: number, dessin: Dessin, type: string, qualite?: number): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = largeur;
  canvas.height = hauteur;
  const contexte = canvas.getContext('2d');
  if (contexte === null) {
    throw new Error('canvas 2D indisponible');
  }
  dessin(contexte, largeur, hauteur);
  return new Promise<Blob>((ok, ko) =>
    canvas.toBlob((blob) => (blob === null ? ko(new Error('toBlob')) : ok(blob)), type, qualite),
  );
}

/** JPEG dessiné, sans métadonnées (sortie du canvas). */
export function jpegSansExif(largeur: number, hauteur: number, dessin: Dessin): Promise<Blob> {
  return imageCanvas(largeur, hauteur, dessin, 'image/jpeg', 0.95);
}

/**
 * JPEG d'appareil photo : le segment JFIF (APP0) du canvas est remplacé par un segment EXIF (APP1) portant l'orientation,
 * le fabricant {@link APPAREIL_DE_TEST} et une position GPS (5° 21′ N, 4° 1′ O : Abidjan).
 */
export async function jpegAvecExif(largeur: number, hauteur: number, dessin: Dessin, options: OptionsExif = {}): Promise<Blob> {
  const octets = new Uint8Array(await (await jpegSansExif(largeur, hauteur, dessin)).arrayBuffer());
  let suite = 2;
  if (octets[2] === 0xff && octets[3] === 0xe0) {
    suite = 4 + ((octets[4] << 8) | octets[5]);
  }
  const app1 = segmentExif(options.orientation ?? 1);
  return new Blob([octets.slice(0, 2), app1, octets.slice(suite)], { type: 'image/jpeg' });
}

/** PNG dessiné (transparence possible). */
export function pngDe(largeur: number, hauteur: number, dessin: Dessin): Promise<Blob> {
  return imageCanvas(largeur, hauteur, dessin, 'image/png');
}

/** Marqueurs des segments d'un JPEG, du SOI jusqu'aux données (SOS) : `e1` = APP1 (EXIF, XMP). */
export function segmentsJpeg(octets: Uint8Array): number[] {
  const marqueurs: number[] = [];
  let position = 2;
  while (position + 3 < octets.length && octets[position] === 0xff) {
    const marqueur = octets[position + 1];
    marqueurs.push(marqueur);
    if (marqueur === 0xda) {
      break;
    }
    position += 2 + ((octets[position + 2] << 8) | octets[position + 3]);
  }
  return marqueurs;
}

export function contientTexte(octets: Uint8Array, texte: string): boolean {
  const cherche = [...texte].map((c) => c.charCodeAt(0));
  for (let i = 0; i + cherche.length <= octets.length; i++) {
    if (cherche.every((octet, j) => octets[i + j] === octet)) {
      return true;
    }
  }
  return false;
}

/** Couleur d'un pixel d'une image décodée par le navigateur (orientation EXIF appliquée). */
export async function pixel(image: Blob, x: number, y: number): Promise<[number, number, number]> {
  const bitmap = await createImageBitmap(image);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const contexte = canvas.getContext('2d')!;
  contexte.drawImage(bitmap, 0, 0);
  bitmap.close();
  const [r, g, b] = contexte.getImageData(x, y, 1, 1).data;
  return [r, g, b];
}

export async function dimensionsDecodees(image: Blob): Promise<{ largeur: number; hauteur: number }> {
  const bitmap = await createImageBitmap(image);
  const dimensions = { largeur: bitmap.width, hauteur: bitmap.height };
  bitmap.close();
  return dimensions;
}

/**
 * Segment APP1 « Exif » en gros-boutiste (« MM ») : IFD0 = fabricant (0x010F), orientation (0x0112), pointeur GPS
 * (0x8825) ; IFD GPS = latitude N 5° 21′, longitude O 4° 1′.
 */
function segmentExif(orientation: number): Uint8Array {
  const fabricant = [...APPAREIL_DE_TEST, '\0'].map((c) => c.charCodeAt(0));
  // Les valeurs désignées par un décalage commencent sur un mot (décalage pair), comme l'exige TIFF.
  const fabricantAligne = fabricant.length % 2 === 0 ? fabricant : [...fabricant, 0];
  const IFD0 = 8;
  const IFD_GPS = IFD0 + 2 + 3 * 12 + 4;
  const DONNEES = IFD_GPS + 2 + 4 * 12 + 4;
  const LATITUDE = DONNEES + fabricantAligne.length;
  const LONGITUDE = LATITUDE + 24;
  const tiff: number[] = [];
  const u16 = (n: number): void => void tiff.push((n >> 8) & 0xff, n & 0xff);
  const u32 = (n: number): void => void tiff.push((n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff);
  const entree = (etiquette: number, type: number, nombre: number, valeur: () => void): void => {
    u16(etiquette);
    u16(type);
    u32(nombre);
    valeur();
  };
  const ASCII = 2;
  const SHORT = 3;
  const LONG = 4;
  const RATIONAL = 5;
  tiff.push(0x4d, 0x4d);
  u16(0x2a);
  u32(IFD0);
  u16(3);
  entree(0x010f, ASCII, fabricant.length, () => u32(DONNEES));
  entree(0x0112, SHORT, 1, () => { u16(orientation); u16(0); });
  entree(0x8825, LONG, 1, () => u32(IFD_GPS));
  u32(0);
  u16(4);
  entree(0x0001, ASCII, 2, () => tiff.push(0x4e, 0, 0, 0));
  entree(0x0002, RATIONAL, 3, () => u32(LATITUDE));
  entree(0x0003, ASCII, 2, () => tiff.push(0x57, 0, 0, 0));
  entree(0x0004, RATIONAL, 3, () => u32(LONGITUDE));
  u32(0);
  tiff.push(...fabricantAligne);
  for (const [degres, minutes] of [[5, 21], [4, 1]]) {
    u32(degres); u32(1); u32(minutes); u32(1); u32(0); u32(1);
  }
  const contenu = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
  const longueur = contenu.length + 2;
  return Uint8Array.from([0xff, 0xe1, (longueur >> 8) & 0xff, longueur & 0xff, ...contenu]);
}
