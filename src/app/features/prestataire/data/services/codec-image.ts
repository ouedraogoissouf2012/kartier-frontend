import { InjectionToken, inject } from '@angular/core';
import { Dimensions } from '../../domain/models/piece-identite.model';
import { CodecImageCanvas } from './codec-image-canvas';

/** Image décodée par le navigateur, orientation EXIF déjà appliquée (dimensions telles qu'affichées). */
export interface ImageDecodee {
  readonly source: CanvasImageSource;
  readonly largeur: number;
  readonly hauteur: number;
  /** Libère la mémoire du décodage (plusieurs dizaines de Mo pour une photo d'appareil). */
  liberer(): void;
}

/**
 * Décodage et réencodage d'une photo, isolés du préparateur pour que ses règles (garde, réduction, échelle de qualités)
 * se testent sans canvas. L'implémentation du navigateur est {@link CodecImageCanvas}.
 */
export interface CodecImage {
  /** Décode l'image en appliquant son orientation EXIF ; rejette si elle est illisible. */
  decoder(source: Blob): Promise<ImageDecodee>;
  /**
   * Redessine l'image aux dimensions données, sur fond blanc, puis l'encode en JPEG à la qualité donnée (0 à 1). La
   * sortie ne porte aucune métadonnée de la source.
   */
  encoderJpeg(image: ImageDecodee, dimensions: Dimensions, qualite: number): Promise<Blob>;
}

export const CODEC_IMAGE = new InjectionToken<CodecImage>('CodecImage', {
  providedIn: 'root',
  factory: () => inject(CodecImageCanvas),
});
