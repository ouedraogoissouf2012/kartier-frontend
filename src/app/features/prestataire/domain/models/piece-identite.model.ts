import { TypeDocumentKyc } from '../../../../shared/kyc/type-document-kyc';

/**
 * Pièce d'identité choisie par le prestataire, préparée pour l'envoi (issue frontend #9, mêmes règles que le client
 * mobile, `ReglesPieceIdentite`). Le serveur reste l'autorité : ces règles évitent seulement un envoi voué au refus.
 *
 * - Un PDF est envoyé tel quel, s'il tient dans {@link TAILLE_MAX_PIECE_OCTETS}.
 * - Une photo (JPEG ou PNG) est toujours redessinée puis réencodée en JPEG : orientation appliquée, côté le plus long
 *   ramené à {@link REGLES_PHOTO.coteMaxPixels}, transparence aplatie sur blanc, et AUCUNE métadonnée (position GPS,
 *   appareil, date, vignette). 2000 px gardent une carte lisible (environ 400 points par pouce quand elle occupe 70 % de
 *   la largeur) pour quelques centaines de kilo-octets. La première qualité JPEG qui tient sous la taille maximale est
 *   retenue.
 * - Le décodage se fait en mémoire, environ 4 octets par pixel : au-delà de {@link REGLES_PHOTO.pixelsSourceMax}, la
 *   photo est refusée avec une explication, décidée sur l'en-tête, avant tout décodage.
 */

/** 5 Mio : `DocumentKyc.TAILLE_MAX_OCTETS` et `spring.servlet.multipart.max-file-size` du backend. */
export const TAILLE_MAX_PIECE_OCTETS = 5 * 1024 * 1024;

export const REGLES_PHOTO = {
  coteMaxPixels: 2000,
  /** Assez pour les capteurs de 50 Mpx (8160 × 6120), en dessous de ceux de 64 Mpx. */
  pixelsSourceMax: 52_000_000,
  /** Qualités JPEG essayées dans l'ordre, jusqu'à ce que la pièce tienne dans la taille maximale. */
  qualitesJpeg: [0.85, 0.75, 0.65] as readonly number[],
} as const;

export interface Dimensions {
  readonly largeur: number;
  readonly hauteur: number;
}

/** Pièce prête à partir. Elle ne vit qu'en mémoire, le temps de la page : jamais stockée dans le navigateur. */
export interface PiecePreparee {
  /** JPEG pour une photo (toujours réencodée), PDF tel quel. */
  readonly format: TypeDocumentKyc;
  /** Octets envoyés, figés à la préparation : ce que montre l'aperçu est ce qui part. */
  readonly contenu: Blob;
  /** Nom du fichier choisi, montré au prestataire seulement : il n'est jamais envoyé (il peut contenir son nom). */
  readonly nomOrigine: string;
  /** Vrai pour une photo : position, appareil et date ont été retirés. Un PDF part tel quel. */
  readonly metadonneesRetirees: boolean;
}

/**
 * Pourquoi un fichier ne peut pas devenir une pièce à envoyer :
 * - `VIDE` : fichier de 0 octet ;
 * - `INTROUVABLE` : le navigateur n'a pas pu le lire (déplacé, supprimé, droits) ;
 * - `FORMAT_NON_ACCEPTE` : ni JPEG, ni PNG, ni PDF (reconnu aux octets : HEIC, WebP, GIF… ne le sont pas) ;
 * - `IMAGE_ILLISIBLE` : JPEG ou PNG abîmé, ou que le navigateur ne sait pas décoder ;
 * - `DEFINITION_TROP_GRANDE` : photo de plus de 52 Mpx ;
 * - `PDF_TROP_VOLUMINEUX` : PDF de plus de 5 Mio ;
 * - `PHOTO_TROP_VOLUMINEUSE` : même à la plus basse qualité, la photo réencodée dépasse 5 Mio.
 */
export type RaisonEchecPiece =
  | 'VIDE'
  | 'INTROUVABLE'
  | 'FORMAT_NON_ACCEPTE'
  | 'IMAGE_ILLISIBLE'
  | 'DEFINITION_TROP_GRANDE'
  | 'PDF_TROP_VOLUMINEUX'
  | 'PHOTO_TROP_VOLUMINEUSE';

/** Échec de préparation, sans rien du contenu ni du nom du fichier (ni dans le message, ni dans les journaux). */
export class EchecPiece extends Error {
  constructor(
    readonly raison: RaisonEchecPiece,
    /** Définition de la photo refusée, arrondie (seulement pour `DEFINITION_TROP_GRANDE`). */
    readonly megapixels: number | null = null,
  ) {
    super(`Pièce d’identité : ${raison}`);
    this.name = 'EchecPiece';
  }
}

/** La photo peut être décodée sans risquer d'épuiser la mémoire du navigateur. */
export function definitionAcceptee(dimensions: Dimensions): boolean {
  return dimensions.largeur * dimensions.hauteur <= REGLES_PHOTO.pixelsSourceMax;
}

export function megapixels(dimensions: Dimensions): number {
  return Math.round((dimensions.largeur * dimensions.hauteur) / 1_000_000);
}

/**
 * Dimensions après réduction : le côté le plus long ramené à `coteMax`, proportions gardées (arrondi au plus proche,
 * au moins un pixel). Une image plus petite n'est jamais agrandie.
 */
export function dimensionsReduites(dimensions: Dimensions, coteMax: number = REGLES_PHOTO.coteMaxPixels): Dimensions {
  const { largeur, hauteur } = dimensions;
  if (largeur <= 0 || hauteur <= 0) {
    throw new RangeError(`dimensions invalides : ${largeur} × ${hauteur}`);
  }
  const coteLong = Math.max(largeur, hauteur);
  if (coteLong <= coteMax) {
    return { largeur, hauteur };
  }
  const echelle = coteMax / coteLong;
  const reduire = (cote: number): number => Math.max(1, Math.round(cote * echelle));
  return { largeur: reduire(largeur), hauteur: reduire(hauteur) };
}

/**
 * Dimensions déclarées par l'en-tête d'une image (avant toute orientation EXIF : leur produit suffit à la garde), ou
 * `null` si l'en-tête est tronqué, abîmé, ou ne les donne pas dans les octets fournis.
 */
export function dimensionsImage(tete: Uint8Array, format: 'JPEG' | 'PNG'): Dimensions | null {
  return format === 'PNG' ? dimensionsPng(tete) : dimensionsJpeg(tete);
}

/** Bloc IHDR, toujours le premier : longueur (4), type (4), largeur (4), hauteur (4), après la signature (8). */
function dimensionsPng(tete: Uint8Array): Dimensions | null {
  if (tete.length < 24 || String.fromCharCode(tete[12], tete[13], tete[14], tete[15]) !== 'IHDR') {
    return null;
  }
  return dimensionsValides(uint32(tete, 16), uint32(tete, 20));
}

/** Marqueurs SOF (début d'image) : C0 à CF, sauf C4 (tables de Huffman), C8 (réservé) et CC (codage arithmétique). */
function estSof(marqueur: number): boolean {
  return marqueur >= 0xc0 && marqueur <= 0xcf && marqueur !== 0xc4 && marqueur !== 0xc8 && marqueur !== 0xcc;
}

/** Marqueurs sans longueur : TEM (01) et RST0 à RST7 (D0 à D7). */
function estSansLongueur(marqueur: number): boolean {
  return marqueur === 0x01 || (marqueur >= 0xd0 && marqueur <= 0xd7);
}

/**
 * Parcourt les segments depuis le marqueur SOI jusqu'au premier SOF : hauteur puis largeur, sur 2 octets chacune,
 * après la précision. Les données de l'image (SOS) ou sa fin (EOI) avant tout SOF rendent l'en-tête illisible.
 */
function dimensionsJpeg(tete: Uint8Array): Dimensions | null {
  if (tete.length < 2 || tete[0] !== 0xff || tete[1] !== 0xd8) {
    return null;
  }
  let position = 2;
  while (position < tete.length) {
    if (tete[position] !== 0xff) {
      return null;
    }
    while (position < tete.length && tete[position] === 0xff) {
      position++; // octets de remplissage
    }
    if (position >= tete.length) {
      return null;
    }
    const marqueur = tete[position++];
    if (estSansLongueur(marqueur)) {
      continue;
    }
    if (marqueur === 0xda || marqueur === 0xd9 || position + 1 >= tete.length) {
      return null;
    }
    const longueur = (tete[position] << 8) | tete[position + 1];
    if (longueur < 2) {
      return null;
    }
    if (estSof(marqueur)) {
      if (position + 6 >= tete.length) {
        return null;
      }
      const hauteur = (tete[position + 3] << 8) | tete[position + 4];
      const largeur = (tete[position + 5] << 8) | tete[position + 6];
      return dimensionsValides(largeur, hauteur);
    }
    position += longueur;
  }
  return null;
}

function dimensionsValides(largeur: number, hauteur: number): Dimensions | null {
  return largeur > 0 && hauteur > 0 ? { largeur, hauteur } : null;
}

function uint32(octets: Uint8Array, position: number): number {
  return ((octets[position] << 24) | (octets[position + 1] << 16) | (octets[position + 2] << 8) | octets[position + 3]) >>> 0;
}
