import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import {
  Dimensions,
  EchecPiece,
  PiecePreparee,
  RaisonEchecPiece,
  TAILLE_MAX_PIECE_OCTETS,
} from '../../domain/models/piece-identite.model';
import {
  APPAREIL_DE_TEST,
  GAUCHE_ROUGE_DROITE_BLEUE,
  contientTexte,
  dimensionsDecodees,
  jpegAvecExif,
  segmentsJpeg,
} from '../../testing/images-test';
import { CODEC_IMAGE, CodecImage, ImageDecodee } from './codec-image';
import { PreparateurPieceNavigateur, TETE_LUE_OCTETS } from './preparateur-piece-navigateur';

/** Codec substitué : décodage aux dimensions voulues, encodage à la taille voulue pour chaque qualité. */
class CodecFactice implements CodecImage {
  dimensions: Dimensions = { largeur: 4000, hauteur: 3000 };
  tailleParQualite: Record<number, number> = {};
  echecDecodage = false;
  echecEncodage = false;
  readonly decodages: Blob[] = [];
  readonly encodages: { dimensions: Dimensions; qualite: number }[] = [];
  liberations = 0;

  async decoder(source: Blob): Promise<ImageDecodee> {
    this.decodages.push(source);
    if (this.echecDecodage) {
      throw new DOMException('The source image could not be decoded.', 'InvalidStateError');
    }
    return {
      source: document.createElement('canvas'),
      largeur: this.dimensions.largeur,
      hauteur: this.dimensions.hauteur,
      liberer: () => this.liberations++,
    };
  }

  async encoderJpeg(_image: ImageDecodee, dimensions: Dimensions, qualite: number): Promise<Blob> {
    this.encodages.push({ dimensions, qualite });
    if (this.echecEncodage) {
      throw new Error('encodage JPEG impossible');
    }
    return new Blob([new Uint8Array(this.tailleParQualite[qualite] ?? 1000)], { type: 'image/jpeg' });
  }
}

const SOI = [0xff, 0xd8];
const sof = (largeur: number, hauteur: number): number[] =>
  [0xff, 0xc0, 0x00, 0x11, 8, hauteur >> 8, hauteur & 0xff, largeur >> 8, largeur & 0xff, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1];
const enteteJpeg = (largeur: number, hauteur: number, avant: number[] = []): Uint8Array =>
  Uint8Array.from([...SOI, ...avant, ...sof(largeur, hauteur), 0xff, 0xda, 0x00, 0x02, 1, 2, 3, 0xff, 0xd9]);
const fichier = (contenu: BlobPart[], nom = 'photo.jpg', type = 'image/jpeg'): File => new File(contenu, nom, { type });
const pdf = (taille: number): Uint8Array => {
  const octets = new Uint8Array(taille);
  octets.set([...'%PDF-1.7\n'].map((c) => c.charCodeAt(0)));
  return octets;
};

describe('PreparateurPieceNavigateur', () => {
  let codec: CodecFactice;
  let preparateur: PreparateurPieceNavigateur;

  const preparer = (f: File): Promise<PiecePreparee> => firstValueFrom(preparateur.preparer(f));
  const raisonDe = async (f: File): Promise<RaisonEchecPiece> => {
    try {
      await preparer(f);
    } catch (e) {
      expect(e).toBeInstanceOf(EchecPiece);
      return (e as EchecPiece).raison;
    }
    throw new Error('préparation réussie alors qu’un échec était attendu');
  };

  beforeEach(() => {
    codec = new CodecFactice();
    TestBed.configureTestingModule({ providers: [{ provide: CODEC_IMAGE, useValue: codec }] });
    preparateur = TestBed.inject(PreparateurPieceNavigateur);
  });

  it('ne fait rien avant qu’on s’abonne', () => {
    preparateur.preparer(fichier([enteteJpeg(10, 10)]));
    expect(codec.decodages.length).toBe(0);
  });

  describe('contrôles communs', () => {
    it('refuse un fichier vide', async () => {
      expect(await raisonDe(fichier([]))).toBe('VIDE');
    });

    it('signale un fichier que le navigateur ne peut pas lire (déplacé, supprimé)', async () => {
      spyOn(Blob.prototype, 'arrayBuffer').and.rejectWith(new DOMException('illisible', 'NotReadableError'));
      expect(await raisonDe(fichier([enteteJpeg(10, 10)]))).toBe('INTROUVABLE');
    });

    it('reconnaît le format aux octets, jamais au nom ni au type annoncé', async () => {
      expect(await raisonDe(fichier(['GIF89a…'], 'carte.jpg', 'image/jpeg'))).toBe('FORMAT_NON_ACCEPTE');
      expect(await raisonDe(fichier(['MZ…'], 'carte.pdf', 'application/pdf'))).toBe('FORMAT_NON_ACCEPTE');
      expect(await raisonDe(fichier(['RIFF\u0000\u0000\u0000\u0000WEBP'], 'carte.webp', 'image/webp'))).toBe('FORMAT_NON_ACCEPTE');
      const jpegDeguise = await preparer(fichier([enteteJpeg(10, 10)], 'scan.pdf', 'application/pdf'));
      expect(jpegDeguise.format).toBe('JPEG');
    });

    it('ne lit que la tête du fichier pour en décider', async () => {
      const lecture = spyOn(Blob.prototype, 'slice').and.callThrough();
      await raisonDe(fichier([new Uint8Array(3 * TETE_LUE_OCTETS)], 'film.mp4', 'video/mp4'));
      expect(lecture).toHaveBeenCalledWith(0, TETE_LUE_OCTETS);
    });
  });

  describe('PDF', () => {
    it('est envoyé tel quel, octet pour octet, figé au moment du choix', async () => {
      const octets = pdf(2048);
      octets[2047] = 0x2a;
      const piece = await preparer(fichier([octets], 'CNI Awa.pdf', ''));
      expect(piece.format).toBe('PDF');
      expect(piece.metadonneesRetirees).toBeFalse();
      expect(piece.nomOrigine).toBe('CNI Awa.pdf');
      expect(piece.contenu.type).toBe('application/pdf');
      expect(new Uint8Array(await piece.contenu.arrayBuffer())).toEqual(octets);
      expect(codec.decodages.length).toBe(0);
    });

    it('est accepté jusqu’à 5 Mio inclus, refusé au-delà', async () => {
      expect((await preparer(fichier([pdf(TAILLE_MAX_PIECE_OCTETS)], 'a.pdf'))).contenu.size).toBe(TAILLE_MAX_PIECE_OCTETS);
      expect(await raisonDe(fichier([pdf(TAILLE_MAX_PIECE_OCTETS + 1)], 'b.pdf'))).toBe('PDF_TROP_VOLUMINEUX');
    });

    it('ne lit jamais en entier un PDF trop lourd (seulement sa tête)', async () => {
      const lectures = spyOn(Blob.prototype, 'arrayBuffer').and.callThrough();
      await raisonDe(fichier([pdf(TAILLE_MAX_PIECE_OCTETS + 1)], 'b.pdf'));
      expect(lectures.calls.all().map((c) => (c.object as Blob).size)).toEqual([TETE_LUE_OCTETS]);
    });

    describe('copie figée contrôlée à nouveau (fichier modifié sur le disque entre la tête et la lecture complète)', () => {
      /** Fichier dont la tête est celle d'un PDF de 1 Kio, mais dont la lecture complète rend `complet`. */
      const change = (complet: Uint8Array): File => {
        const tete = new Blob([pdf(1024)]);
        return {
          name: 'change.pdf', size: 1024, type: 'application/pdf',
          slice: () => tete,
          arrayBuffer: async () => complet.buffer,
        } as unknown as File;
      };

      it('refuse une copie devenue trop lourde', async () => {
        expect(await raisonDe(change(pdf(TAILLE_MAX_PIECE_OCTETS + 1)))).toBe('PDF_TROP_VOLUMINEUX');
      });

      it('refuse une copie qui n’est plus un PDF', async () => {
        expect(await raisonDe(change(Uint8Array.from([0x4d, 0x5a, 0x90, 0x00, 0x03])))).toBe('FORMAT_NON_ACCEPTE');
      });

      it('refuse une copie devenue vide', async () => {
        expect(await raisonDe(change(new Uint8Array(0)))).toBe('VIDE');
      });
    });
  });

  describe('photo', () => {
    it('refuse un en-tête illisible sans rien décoder', async () => {
      expect(await raisonDe(fichier([Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, 0x00])]))).toBe('IMAGE_ILLISIBLE');
      expect(codec.decodages.length).toBe(0);
    });

    it('cherche les dimensions dans le premier Mio seulement', async () => {
      const app = (n: number): number[] => [0xff, 0xe2, 0xff, 0xff, ...new Array<number>(0xfffd).fill(0)].slice(0, n);
      const bourrage = Array.from({ length: 17 }, () => app(0x10001)).flat();
      expect(bourrage.length).toBeGreaterThan(TETE_LUE_OCTETS);
      expect(await raisonDe(fichier([enteteJpeg(10, 10, bourrage)]))).toBe('IMAGE_ILLISIBLE');
    });

    it('refuse au-delà de 52 Mpx, décidé sur l’en-tête, avant tout décodage', async () => {
      try {
        await preparer(fichier([enteteJpeg(9248, 6936)]));
        fail('préparation réussie');
      } catch (e) {
        expect((e as EchecPiece).raison).toBe('DEFINITION_TROP_GRANDE');
        expect((e as EchecPiece).megapixels).toBe(64);
      }
      expect(codec.decodages.length).toBe(0);
    });

    it('accepte une photo de 50 Mpx (8160 × 6120)', async () => {
      codec.dimensions = { largeur: 8160, hauteur: 6120 };
      expect((await preparer(fichier([enteteJpeg(8160, 6120)]))).format).toBe('JPEG');
    });

    it('lit aussi les dimensions d’un PNG', async () => {
      const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52,
        0, 0, 0x27, 0x10, 0, 0, 0x27, 0x10, 8, 6, 0, 0, 0]);
      expect(await raisonDe(fichier([png], 'scan.png', 'image/png'))).toBe('DEFINITION_TROP_GRANDE');
    });

    it('refuse une photo que le navigateur ne sait pas décoder', async () => {
      codec.echecDecodage = true;
      expect(await raisonDe(fichier([enteteJpeg(10, 10)]))).toBe('IMAGE_ILLISIBLE');
    });

    it('décode le fichier choisi, puis réduit à 2000 px selon les dimensions décodées (orientation appliquée)', async () => {
      const choisi = fichier([enteteJpeg(4000, 3000)]);
      codec.dimensions = { largeur: 3000, hauteur: 4000 };
      const piece = await preparer(choisi);
      expect(codec.decodages.length).toBe(1);
      expect(codec.decodages[0]).toBe(choisi);
      expect(codec.encodages).toEqual([{ dimensions: { largeur: 1500, hauteur: 2000 }, qualite: 0.85 }]);
      expect(piece).toEqual(jasmine.objectContaining({ format: 'JPEG', nomOrigine: 'photo.jpg', metadonneesRetirees: true }));
      expect(piece.contenu.type).toBe('image/jpeg');
    });

    it('refuse une image décodée plus grande que ce qu’annonçait son en-tête', async () => {
      codec.dimensions = { largeur: 9248, hauteur: 6936 };
      expect(await raisonDe(fichier([enteteJpeg(10, 10)]))).toBe('DEFINITION_TROP_GRANDE');
      expect(codec.encodages.length).toBe(0);
      expect(codec.liberations).toBe(1);
    });

    it('garde la première qualité qui tient sous 5 Mio (limite incluse)', async () => {
      codec.tailleParQualite = { 0.85: TAILLE_MAX_PIECE_OCTETS + 1, 0.75: TAILLE_MAX_PIECE_OCTETS, 0.65: 10 };
      const piece = await preparer(fichier([enteteJpeg(4000, 3000)]));
      expect(codec.encodages.map((e) => e.qualite)).toEqual([0.85, 0.75]);
      expect(piece.contenu.size).toBe(TAILLE_MAX_PIECE_OCTETS);
    });

    it('refuse une photo qui dépasse 5 Mio même à la plus basse qualité', async () => {
      codec.tailleParQualite = { 0.85: TAILLE_MAX_PIECE_OCTETS + 3, 0.75: TAILLE_MAX_PIECE_OCTETS + 2, 0.65: TAILLE_MAX_PIECE_OCTETS + 1 };
      expect(await raisonDe(fichier([enteteJpeg(4000, 3000)]))).toBe('PHOTO_TROP_VOLUMINEUSE');
      expect(codec.encodages.map((e) => e.qualite)).toEqual([0.85, 0.75, 0.65]);
    });

    it('refuse une image décodée sans dimension', async () => {
      codec.dimensions = { largeur: 0, hauteur: 0 };
      expect(await raisonDe(fichier([enteteJpeg(10, 10)]))).toBe('IMAGE_ILLISIBLE');
      expect(codec.encodages.length).toBe(0);
    });

    it('ne laisse jamais passer une erreur brute : toute erreur inattendue devient « fichier illisible par le navigateur »', async () => {
      const decoder = codec.decoder.bind(codec);
      spyOn(codec, 'decoder').and.callFake(async (source: Blob) => ({
        ...(await decoder(source)),
        liberer: () => { throw new TypeError('fermeture impossible'); },
      }));
      expect(await raisonDe(fichier([enteteJpeg(10, 10)]))).toBe('INTROUVABLE');
    });

    it('signale un échec d’encodage comme une image illisible', async () => {
      codec.echecEncodage = true;
      expect(await raisonDe(fichier([enteteJpeg(10, 10)]))).toBe('IMAGE_ILLISIBLE');
    });

    it('libère toujours la mémoire du décodage, réussite ou échec', async () => {
      await preparer(fichier([enteteJpeg(10, 10)]));
      codec.tailleParQualite = { 0.85: TAILLE_MAX_PIECE_OCTETS + 1, 0.75: TAILLE_MAX_PIECE_OCTETS + 1, 0.65: TAILLE_MAX_PIECE_OCTETS + 1 };
      await raisonDe(fichier([enteteJpeg(10, 10)]));
      codec.echecEncodage = true;
      await raisonDe(fichier([enteteJpeg(10, 10)]));
      expect(codec.liberations).toBe(3);
    });
  });
});

describe('PreparateurPieceNavigateur avec le codec du navigateur (Chrome réel)', () => {
  it('prépare une photo d’appareil : droite, réduite, et sans EXIF ni position GPS', async () => {
    const preparateur = TestBed.inject(PreparateurPieceNavigateur);
    const photo = await jpegAvecExif(2400, 1200, GAUCHE_ROUGE_DROITE_BLEUE, { orientation: 6 });
    expect(contientTexte(new Uint8Array(await photo.arrayBuffer()), APPAREIL_DE_TEST)).toBeTrue();

    const piece = await firstValueFrom(preparateur.preparer(new File([photo], 'IMG_0042.jpg', { type: 'image/jpeg' })));

    const octets = new Uint8Array(await piece.contenu.arrayBuffer());
    expect(piece.format).toBe('JPEG');
    expect(segmentsJpeg(octets)).not.toContain(0xe1);
    expect(contientTexte(octets, APPAREIL_DE_TEST)).toBeFalse();
    expect(await dimensionsDecodees(piece.contenu)).toEqual({ largeur: 1000, hauteur: 2000 });
  });
});
