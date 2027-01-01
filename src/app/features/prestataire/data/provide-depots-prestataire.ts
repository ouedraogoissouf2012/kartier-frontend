import { Provider } from '@angular/core';
import {
  CONFIANCE_PRESTATAIRE_REPOSITORY,
  DEMANDES_RECUES_REPOSITORY,
  PREPARATEUR_PIECE,
  PROFIL_PRESTATAIRE_REPOSITORY,
  SERVICES_PRESTATAIRE_REPOSITORY,
  VERIFICATION_IDENTITE_REPOSITORY,
} from '../domain/repositories/prestataire.repositories';
import { HttpConfiancePrestataireRepository } from './repositories/http-confiance-prestataire.repository';
import { HttpVerificationIdentiteRepository } from './repositories/http-verification-identite.repository';
import { PreparateurPieceNavigateur } from './services/preparateur-piece-navigateur';
import { HttpDemandesRecuesRepository } from './repositories/http-demandes-recues.repository';
import { HttpProfilPrestataireRepository } from './repositories/http-profil-prestataire.repository';
import { HttpServicesPrestataireRepository } from './repositories/http-services-prestataire.repository';
import { provideDepotRevue } from '../../revue/data/provide-depot-revue';

/**
 * Liaison des ports de la feature prestataire à leurs implémentations HTTP (fournie par la route de l'espace), dont celui
 * de la revue en double aveugle (#8), commun aux deux espaces.
 */
export function provideDepotsPrestataire(): Provider[] {
  return [
    // Vérification d'identité (#9) : dossier et envoi de la pièce, préparée dans le navigateur.
    { provide: VERIFICATION_IDENTITE_REPOSITORY, useExisting: HttpVerificationIdentiteRepository },
    { provide: PREPARATEUR_PIECE, useExisting: PreparateurPieceNavigateur },
    { provide: PROFIL_PRESTATAIRE_REPOSITORY, useExisting: HttpProfilPrestataireRepository },
    { provide: CONFIANCE_PRESTATAIRE_REPOSITORY, useExisting: HttpConfiancePrestataireRepository },
    { provide: SERVICES_PRESTATAIRE_REPOSITORY, useExisting: HttpServicesPrestataireRepository },
    { provide: DEMANDES_RECUES_REPOSITORY, useExisting: HttpDemandesRecuesRepository },
    ...provideDepotRevue(),
  ];
}
