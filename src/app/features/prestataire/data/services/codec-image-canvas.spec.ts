import { TestBed } from '@angular/core/testing';
import {
  APPAREIL_DE_TEST,
  GAUCHE_ROUGE_DROITE_BLEUE,
  contientTexte,
  dimensionsDecodees,
  jpegAvecExif,
  jpegSansExif,
  pixel,
  pngDe,
  segmentsJpeg,
} from '../../testing/images-test';
import { CODEC_IMAGE } from './codec-image';
import { CodecImageCanvas } from './codec-image-canvas';

const octetsDe = async (blob: Blob): Promise<Uint8Array> => new Uint8Array(await blob.arrayBuffer());
const estRouge = ([r, g, b]: [number, number, number]): boolean => r > 190 && g < 70 && b < 70;
const estBleu = ([r, g, b]: [number, number, number]): boolean => b > 190 && r < 70 && g < 70;
const estBlanc = ([r, g, b]: [number, number, number]): boolean => r > 245 && g > 245 && b > 245;

describe('CodecImageCanvas (Chrome réel)', () => {
  let codec: CodecImageCanvas;

  beforeEach(() => {
    codec = TestBed.inject(CodecImageCanvas);
  });

  it('est le codec par défaut du préparateur', () => {
    expect(TestBed.inject(CODEC_IMAGE)).toBe(codec);
  });

  it('vérifie d’abord que l’image de test porte bien EXIF, fabricant et position GPS', async () => {
    const source = await octetsDe(await jpegAvecExif(40, 20, GAUCHE_ROUGE_DROITE_BLEUE, { orientation: 6 }));
    expect(segmentsJpeg(source)[0]).toBe(0xe1);
    expect(contientTexte(source, 'Exif')).toBeTrue();
    expect(contientTexte(source, APPAREIL_DE_TEST)).toBeTrue();
  });

  it('réencode une photo d’appareil en JPEG sans aucun segment EXIF : ni position GPS, ni appareil', async () => {
    const image = await codec.decoder(await jpegAvecExif(40, 20, GAUCHE_ROUGE_DROITE_BLEUE, { orientation: 1 }));
    const jpeg = await codec.encoderJpeg(image, { largeur: image.largeur, hauteur: image.hauteur }, 0.85);
    image.liberer();

    const octets = await octetsDe(jpeg);
    expect(jpeg.type).toBe('image/jpeg');
    expect([...octets.slice(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
    expect(segmentsJpeg(octets)).not.toContain(0xe1);
    expect(contientTexte(octets, 'Exif')).toBeFalse();
    expect(contientTexte(octets, APPAREIL_DE_TEST)).toBeFalse();
  });

  it('applique l’orientation EXIF au décodage : la pièce arrive droite, sans dépendre de métadonnées', async () => {
    // Stockée 40 × 20, à tourner de 90° dans le sens horaire (6) : affichée 20 × 40, la moitié gauche (rouge) en haut.
    const image = await codec.decoder(await jpegAvecExif(40, 20, GAUCHE_ROUGE_DROITE_BLEUE, { orientation: 6 }));
    expect([image.largeur, image.hauteur]).toEqual([20, 40]);
    const jpeg = await codec.encoderJpeg(image, { largeur: 20, hauteur: 40 }, 0.85);
    image.liberer();
    expect(await dimensionsDecodees(jpeg)).toEqual({ largeur: 20, hauteur: 40 });
    expect(estRouge(await pixel(jpeg, 10, 6))).withContext('haut').toBeTrue();
    expect(estBleu(await pixel(jpeg, 10, 33))).withContext('bas').toBeTrue();
  });

  it('applique aussi la rotation inverse (8 : 90° dans le sens antihoraire, la moitié rouge en bas)', async () => {
    const image = await codec.decoder(await jpegAvecExif(40, 20, GAUCHE_ROUGE_DROITE_BLEUE, { orientation: 8 }));
    const jpeg = await codec.encoderJpeg(image, { largeur: image.largeur, hauteur: image.hauteur }, 0.85);
    image.liberer();
    expect(estBleu(await pixel(jpeg, 10, 6))).withContext('haut').toBeTrue();
    expect(estRouge(await pixel(jpeg, 10, 33))).withContext('bas').toBeTrue();
  });

  it('réduit aux dimensions demandées en gardant le dessin', async () => {
    const image = await codec.decoder(await pngDe(2400, 1200, GAUCHE_ROUGE_DROITE_BLEUE));
    const jpeg = await codec.encoderJpeg(image, { largeur: 2000, hauteur: 1000 }, 0.85);
    image.liberer();
    expect(await dimensionsDecodees(jpeg)).toEqual({ largeur: 2000, hauteur: 1000 });
    expect(estRouge(await pixel(jpeg, 500, 500))).toBeTrue();
    expect(estBleu(await pixel(jpeg, 1500, 500))).toBeTrue();
    // La limite rouge/bleu passe de x = 1200 à x = 1000 : l'image est bien mise à l'échelle, pas rognée.
    expect(estRouge(await pixel(jpeg, 960, 500))).withContext('960').toBeTrue();
    expect(estBleu(await pixel(jpeg, 1100, 500))).withContext('1100').toBeTrue();
  });

  it('libère la mémoire du décodage sur demande', async () => {
    const image = await codec.decoder(await pngDe(40, 20, GAUCHE_ROUGE_DROITE_BLEUE));
    expect((image.source as ImageBitmap).width).toBe(40);
    image.liberer();
    expect((image.source as ImageBitmap).width).toBe(0);
  });

  it('aplatit la transparence d’un PNG sur du blanc (lisible en noir sur blanc)', async () => {
    const png = await pngDe(40, 20, (c) => {
      c.clearRect(0, 0, 40, 20);
      c.fillStyle = 'rgb(255, 0, 0)';
      c.fillRect(0, 0, 20, 20);
    });
    const image = await codec.decoder(png);
    const jpeg = await codec.encoderJpeg(image, { largeur: 40, hauteur: 20 }, 0.85);
    image.liberer();
    expect(estRouge(await pixel(jpeg, 5, 10))).toBeTrue();
    expect(estBlanc(await pixel(jpeg, 35, 10))).toBeTrue();
  });

  it('produit un fichier plus léger à qualité plus basse', async () => {
    const bruit = (c: CanvasRenderingContext2D, l: number, h: number): void => {
      for (let x = 0; x < l; x += 4) {
        for (let y = 0; y < h; y += 4) {
          c.fillStyle = `rgb(${(x * 7) % 256}, ${(y * 13) % 256}, ${(x * y) % 256})`;
          c.fillRect(x, y, 4, 4);
        }
      }
    };
    const image = await codec.decoder(await jpegSansExif(400, 300, bruit));
    const haute = await codec.encoderJpeg(image, { largeur: 400, hauteur: 300 }, 0.85);
    const basse = await codec.encoderJpeg(image, { largeur: 400, hauteur: 300 }, 0.65);
    image.liberer();
    expect(basse.size).toBeLessThan(haute.size);
  });

  it('rejette une image illisible (JPEG tronqué)', async () => {
    const entier = await octetsDe(await jpegSansExif(40, 20, GAUCHE_ROUGE_DROITE_BLEUE));
    await expectAsync(codec.decoder(new Blob([entier.slice(0, 40)], { type: 'image/jpeg' }))).toBeRejected();
  });
});
