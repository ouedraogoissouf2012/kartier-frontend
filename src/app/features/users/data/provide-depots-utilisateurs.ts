import { Provider } from '@angular/core';
import {
  COMPTES_REPOSITORY,
  KYC_ADMIN_REPOSITORY,
  PROFILS_PUBLICS_REPOSITORY,
  TRUST_SCORES_REPOSITORY,
} from '../domain/repositories/utilisateurs.repositories';
import { HttpComptesRepository } from './repositories/http-comptes.repository';
import { HttpKycAdminRepository } from './repositories/http-kyc-admin.repository';
import { HttpProfilsPublicsRepository } from './repositories/http-profils-publics.repository';
import { HttpTrustScoresRepository } from './repositories/http-trust-scores.repository';

/** Liaison des ports de l'administration des utilisateurs à leurs implémentations HTTP (fournie par la route de l'espace). */
export function provideDepotsUtilisateurs(): Provider[] {
  return [
    { provide: COMPTES_REPOSITORY, useExisting: HttpComptesRepository },
    { provide: KYC_ADMIN_REPOSITORY, useExisting: HttpKycAdminRepository },
    { provide: TRUST_SCORES_REPOSITORY, useExisting: HttpTrustScoresRepository },
    { provide: PROFILS_PUBLICS_REPOSITORY, useExisting: HttpProfilsPublicsRepository },
  ];
}
