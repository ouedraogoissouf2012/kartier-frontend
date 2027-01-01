import {
  EchecPiece,
  REGLES_PHOTO,
  TAILLE_MAX_PIECE_OCTETS,
  definitionAcceptee,
  dimensionsImage,
  dimensionsReduites,
  megapixels,
} from './piece-identite.model';

const SOI = [0xff, 0xd8];
/** Segment JPEG : marqueur, longueur (comprend ses 2 octets), données. */
const segment = (marqueur: number, donnees: number[]): number[] => {
  const longueur = donnees.length + 2;
  return [0xff, marqueur, longueur >> 8, longueur & 0xff, ...donnees];
};
/** Segment de début d'image (SOF) : précision, hauteur, largeur, composantes. */
const sof = (marqueur: number, largeur: number, hauteur: number): number[] =>
  segment(marqueur, [8, hauteur >> 8, hauteur & 0xff, largeur >> 8, largeur & 0xff, 1, 1, 0x11, 0]);
const jpeg = (...morceaux: number[][]): Uint8Array => Uint8Array.from([...SOI, ...morceaux.flat()]);

const ENTETE_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const uint32 = (n: number): number[] => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
const png = (largeur: number, hauteur: number, type = 'IHDR'): Uint8Array =>
  Uint8Array.from([...ENTETE_PNG, ...uint32(13), ...[...type].map((c) => c.charCodeAt(0)), ...uint32(largeur), ...uint32(hauteur), 8, 6, 0, 0, 0]);

describe('Pièce d’identité — règles de préparation', () => {
  it('reprend la taille maximale du serveur : 5 Mio (DocumentKyc.TAILLE_MAX_OCTETS)', () => {
    expect(TAILLE_MAX_PIECE_OCTETS).toBe(5 * 1024 * 1024);
  });

  it('reprend les règles photo du mobile : 2000 px, garde de 52 Mpx, JPEG 85 puis 75 puis 65', () => {
    expect(REGLES_PHOTO.coteMaxPixels).toBe(2000);
    expect(REGLES_PHOTO.pixelsSourceMax).toBe(52_000_000);
    expect(REGLES_PHOTO.qualitesJpeg).toEqual([0.85, 0.75, 0.65]);
  });

  describe('dimensions lues dans l’en-tête, sans décoder l’image', () => {
    it('lit largeur et hauteur du bloc IHDR d’un PNG', () => {
      expect(dimensionsImage(png(1234, 567), 'PNG')).toEqual({ largeur: 1234, hauteur: 567 });
      expect(dimensionsImage(png(70_000, 1), 'PNG')).toEqual({ largeur: 70_000, hauteur: 1 });
    });

    it('refuse un PNG tronqué, sans bloc IHDR en tête, ou de dimension nulle', () => {
      expect(dimensionsImage(png(10, 10).slice(0, 23), 'PNG')).toBeNull();
      expect(dimensionsImage(png(10, 10, 'IDAT'), 'PNG')).toBeNull();
      expect(dimensionsImage(png(0, 10), 'PNG')).toBeNull();
      expect(dimensionsImage(png(10, 0), 'PNG')).toBeNull();
    });

    it('lit le segment SOF d’un JPEG après les segments APPn (EXIF, ICC…)', () => {
      const exif = segment(0xe1, Array.from({ length: 300 }, (_, i) => i & 0xff));
      const icc = segment(0xe2, [1, 2, 3]);
      expect(dimensionsImage(jpeg(exif, icc, sof(0xc0, 4000, 3000)), 'JPEG')).toEqual({ largeur: 4000, hauteur: 3000 });
    });

    it('reconnaît chaque variante de SOF (progressif, arithmétique…), jamais DHT, JPG ni DAC', () => {
      for (const marqueur of [0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]) {
        expect(dimensionsImage(jpeg(sof(marqueur, 640, 480)), 'JPEG')).withContext(marqueur.toString(16))
          .toEqual({ largeur: 640, hauteur: 480 });
      }
      for (const marqueur of [0xc4, 0xc8, 0xcc]) {
        expect(dimensionsImage(jpeg(segment(marqueur, [0, 9, 9, 9, 9, 1, 1, 0x11, 0])), 'JPEG'))
          .withContext(marqueur.toString(16)).toBeNull();
        expect(dimensionsImage(jpeg(segment(marqueur, [1, 2, 3]), sof(0xc0, 20, 10)), 'JPEG'))
          .withContext(`${marqueur.toString(16)} puis SOF0`).toEqual({ largeur: 20, hauteur: 10 });
      }
    });

    it('saute les octets de remplissage FF et les marqueurs sans longueur', () => {
      expect(dimensionsImage(jpeg([0xff, 0xff], [0xff, 0x01], [0xff, 0xd3], sof(0xc0, 12, 34)), 'JPEG'))
        .toEqual({ largeur: 12, hauteur: 34 });
    });

    it('refuse un JPEG dont les données commencent avant le SOF, tronqué ou abîmé', () => {
      expect(dimensionsImage(jpeg(segment(0xda, [1, 2, 3]), sof(0xc0, 10, 10)), 'JPEG')).toBeNull();
      expect(dimensionsImage(jpeg([0xff, 0xd9], sof(0xc0, 10, 10)), 'JPEG')).toBeNull();
      expect(dimensionsImage(jpeg(sof(0xc0, 10, 10)).slice(0, 10), 'JPEG')).toBeNull();
      expect(dimensionsImage(jpeg(segment(0xe1, [1, 2, 3])), 'JPEG')).toBeNull();
      expect(dimensionsImage(jpeg([0x12, 0x34], sof(0xc0, 10, 10)), 'JPEG')).toBeNull();
      expect(dimensionsImage(jpeg([0xff, 0xe0, 0x00, 0x01], sof(0xc0, 10, 10)), 'JPEG')).toBeNull();
      expect(dimensionsImage(jpeg(sof(0xc0, 10, 0)), 'JPEG')).toBeNull();
      expect(dimensionsImage(jpeg(sof(0xc0, 0, 10)), 'JPEG')).toBeNull();
      expect(dimensionsImage(Uint8Array.from([0xff, 0xd9, ...sof(0xc0, 10, 10)]), 'JPEG')).toBeNull();
    });
  });

  describe('garde de définition (mémoire du navigateur)', () => {
    it('accepte jusqu’à 52 Mpx inclus (capteur de 50 Mpx), refuse au-delà', () => {
      expect(definitionAcceptee({ largeur: 8160, hauteur: 6120 })).toBeTrue();
      expect(definitionAcceptee({ largeur: 52_000_000, hauteur: 1 })).toBeTrue();
      expect(definitionAcceptee({ largeur: 52_000_001, hauteur: 1 })).toBeFalse();
      expect(definitionAcceptee({ largeur: 9248, hauteur: 6936 })).toBeFalse();
    });

    it('arrondit la définition au mégapixel le plus proche pour l’expliquer', () => {
      expect(megapixels({ largeur: 9248, hauteur: 6936 })).toBe(64);
      expect(megapixels({ largeur: 1000, hauteur: 1499 })).toBe(1);
      expect(megapixels({ largeur: 1000, hauteur: 1500 })).toBe(2);
    });
  });

  describe('dimensions après réduction', () => {
    it('ramène le côté le plus long à 2000 px en gardant les proportions', () => {
      expect(dimensionsReduites({ largeur: 2400, hauteur: 1800 })).toEqual({ largeur: 2000, hauteur: 1500 });
      expect(dimensionsReduites({ largeur: 3000, hauteur: 4000 })).toEqual({ largeur: 1500, hauteur: 2000 });
    });

    it('n’agrandit jamais une image plus petite, ni celle qui fait exactement 2000 px', () => {
      expect(dimensionsReduites({ largeur: 800, hauteur: 600 })).toEqual({ largeur: 800, hauteur: 600 });
      expect(dimensionsReduites({ largeur: 2000, hauteur: 1999 })).toEqual({ largeur: 2000, hauteur: 1999 });
      expect(dimensionsReduites({ largeur: 2001, hauteur: 10 })).toEqual({ largeur: 2000, hauteur: 10 });
    });

    it('arrondit au plus proche, au moins un pixel', () => {
      expect(dimensionsReduites({ largeur: 3001, hauteur: 2001 })).toEqual({ largeur: 2000, hauteur: 1334 });
      expect(dimensionsReduites({ largeur: 10_000, hauteur: 1 })).toEqual({ largeur: 2000, hauteur: 1 });
    });

    it('refuse des dimensions nulles ou négatives', () => {
      expect(() => dimensionsReduites({ largeur: 0, hauteur: 10 })).toThrowError(/dimensions invalides/);
      expect(() => dimensionsReduites({ largeur: 10, hauteur: -1 })).toThrowError(/dimensions invalides/);
    });
  });

  it('décrit un échec de préparation sans rien du contenu du fichier', () => {
    const echec = new EchecPiece('DEFINITION_TROP_GRANDE', 64);
    expect(echec).toBeInstanceOf(Error);
    expect(echec.raison).toBe('DEFINITION_TROP_GRANDE');
    expect(echec.megapixels).toBe(64);
    expect(echec.message).toBe('Pièce d’identité : DEFINITION_TROP_GRANDE');
    expect(new EchecPiece('VIDE').megapixels).toBeNull();
  });
});
