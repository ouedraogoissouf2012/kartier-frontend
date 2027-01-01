import { Injectable, inject } from '@angular/core';
import { Observable, catchError, defer, from, throwError } from 'rxjs';
import { typeDocumentDepuisSignature } from '../../../../shared/kyc/type-document-kyc';
import {
  Dimensions,
  EchecPiece,
  PiecePreparee,
  REGLES_PHOTO,
  TAILLE_MAX_PIECE_OCTETS,
  definitionAcceptee,
  dimensionsImage,
  dimensionsReduites,
  megapixels,
} from '../../domain/models/piece-identite.model';
import { PreparateurPiece } from '../../domain/repositories/prestataire.repositories';
import { CODEC_IMAGE, ImageDecodee } from './codec-image';

/**
 * Octets lus en tête de fichier pour reconnaître le format et lire les dimensions d'une photo : les segments EXIF, ICC
 * ou XMP qui précèdent les dimensions d'un JPEG font au plus 64 Kio chacun.
 */
export const TETE_LUE_OCTETS = 1024 * 1024;

/**
 * Préparation de la pièce dans le navigateur, selon les règles de `piece-identite.model.ts` : rien ne quitte la mémoire
 * de la page, rien n'est journalisé. Les erreurs émises sont des {@link EchecPiece}.
 */
@Injectable({ providedIn: 'root' })
export class PreparateurPieceNavigateur implements PreparateurPiece {
  private readonly codec = inject(CODEC_IMAGE);

  preparer(fichier: File): Observable<PiecePreparee> {
    return defer(() => from(this.preparerFichier(fichier))).pipe(
      catchError((erreur: unknown) =>
        throwError(() => (erreur instanceof EchecPiece ? erreur : new EchecPiece('INTROUVABLE'))),
      ),
    );
  }

  private async preparerFichier(fichier: File): Promise<PiecePreparee> {
    if (fichier.size === 0) {
      throw new EchecPiece('VIDE');
    }
    const tete = await lire(fichier.slice(0, TETE_LUE_OCTETS));
    const format = typeDocumentDepuisSignature(tete);
    if (format === null) {
      throw new EchecPiece('FORMAT_NON_ACCEPTE');
    }
    return format === 'PDF' ? this.preparerPdf(fichier) : this.preparerPhoto(fichier, format, tete);
  }

  /** Copie figée en mémoire : ce qui a été contrôlé est ce qui part, même si le fichier change sur le disque. */
  private async preparerPdf(fichier: File): Promise<PiecePreparee> {
    if (fichier.size > TAILLE_MAX_PIECE_OCTETS) {
      throw new EchecPiece('PDF_TROP_VOLUMINEUX');
    }
    const octets = await lire(fichier);
    if (octets.length === 0) {
      throw new EchecPiece('VIDE');
    }
    if (octets.length > TAILLE_MAX_PIECE_OCTETS) {
      throw new EchecPiece('PDF_TROP_VOLUMINEUX');
    }
    if (typeDocumentDepuisSignature(octets) !== 'PDF') {
      throw new EchecPiece('FORMAT_NON_ACCEPTE');
    }
    return {
      format: 'PDF',
      contenu: new Blob([octets], { type: 'application/pdf' }),
      nomOrigine: fichier.name,
      metadonneesRetirees: false,
    };
  }

  private async preparerPhoto(fichier: File, format: 'JPEG' | 'PNG', tete: Uint8Array): Promise<PiecePreparee> {
    const annoncees = dimensionsImage(tete, format);
    if (annoncees === null) {
      throw new EchecPiece('IMAGE_ILLISIBLE');
    }
    exigerDefinitionAcceptee(annoncees);
    let image: ImageDecodee;
    try {
      image = await this.codec.decoder(fichier);
    } catch {
      throw new EchecPiece('IMAGE_ILLISIBLE');
    }
    try {
      const decodees = { largeur: image.largeur, hauteur: image.hauteur };
      if (decodees.largeur < 1 || decodees.hauteur < 1) {
        throw new EchecPiece('IMAGE_ILLISIBLE');
      }
      exigerDefinitionAcceptee(decodees);
      const cible = dimensionsReduites(decodees);
      for (const qualite of REGLES_PHOTO.qualitesJpeg) {
        const contenu = await this.encoder(image, cible, qualite);
        if (contenu.size <= TAILLE_MAX_PIECE_OCTETS) {
          return { format: 'JPEG', contenu, nomOrigine: fichier.name, metadonneesRetirees: true };
        }
      }
      throw new EchecPiece('PHOTO_TROP_VOLUMINEUSE');
    } finally {
      image.liberer();
    }
  }

  private async encoder(image: ImageDecodee, cible: Dimensions, qualite: number): Promise<Blob> {
    try {
      return await this.codec.encoderJpeg(image, cible, qualite);
    } catch {
      throw new EchecPiece('IMAGE_ILLISIBLE');
    }
  }
}

function exigerDefinitionAcceptee(dimensions: Dimensions): void {
  if (!definitionAcceptee(dimensions)) {
    throw new EchecPiece('DEFINITION_TROP_GRANDE', megapixels(dimensions));
  }
}

async function lire(contenu: Blob): Promise<Uint8Array> {
  try {
    return new Uint8Array(await contenu.arrayBuffer());
  } catch {
    throw new EchecPiece('INTROUVABLE');
  }
}
