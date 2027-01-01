import { Injectable } from '@angular/core';
import type { Dimensions } from '../../domain/models/piece-identite.model';
// Types seulement : `codec-image.ts` importe cette classe pour sa fabrique par défaut.
import type { CodecImage, ImageDecodee } from './codec-image';

/** Fond d'une transparence aplatie : une pièce d'identité se lit en noir sur blanc. */
const FOND_BLANC = 'rgb(255, 255, 255)';

/**
 * Codec du navigateur : `createImageBitmap` décode (orientation EXIF appliquée), un canvas redessine et encode en JPEG.
 * Un canvas n'écrit que les pixels : position GPS, appareil, date, vignette et autres segments EXIF, XMP ou IPTC de la
 * source ne peuvent pas survivre au réencodage. Rien n'est écrit ailleurs qu'en mémoire.
 */
@Injectable({ providedIn: 'root' })
export class CodecImageCanvas implements CodecImage {
  async decoder(source: Blob): Promise<ImageDecodee> {
    const bitmap = await createImageBitmap(source, { imageOrientation: 'from-image' });
    return { source: bitmap, largeur: bitmap.width, hauteur: bitmap.height, liberer: () => bitmap.close() };
  }

  encoderJpeg(image: ImageDecodee, dimensions: Dimensions, qualite: number): Promise<Blob> {
    const canvas = document.createElement('canvas');
    canvas.width = dimensions.largeur;
    canvas.height = dimensions.hauteur;
    const contexte = canvas.getContext('2d');
    if (contexte === null) {
      return Promise.reject(new Error('canvas 2D indisponible'));
    }
    contexte.fillStyle = FOND_BLANC;
    contexte.fillRect(0, 0, dimensions.largeur, dimensions.hauteur);
    contexte.imageSmoothingEnabled = true;
    contexte.imageSmoothingQuality = 'high';
    contexte.drawImage(image.source, 0, 0, dimensions.largeur, dimensions.hauteur);
    return new Promise<Blob>((resoudre, rejeter) => {
      canvas.toBlob(
        (jpeg) => {
          // Libère tout de suite la mémoire du canvas (plusieurs Mo).
          canvas.width = 0;
          canvas.height = 0;
          if (jpeg === null) {
            rejeter(new Error('encodage JPEG impossible'));
          } else {
            resoudre(jpeg);
          }
        },
        'image/jpeg',
        qualite,
      );
    });
  }
}
