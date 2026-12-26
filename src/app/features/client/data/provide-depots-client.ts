import { Provider } from '@angular/core';
import {
  DEMANDES_CLIENT_REPOSITORY,
  DEVIS_REPOSITORY,
  FICHES_PRESTATAIRES_REPOSITORY,
  PROFIL_CLIENT_REPOSITORY,
  RECHERCHE_SERVICES_REPOSITORY,
  SEQUESTRE_REPOSITORY,
} from '../domain/repositories/client.repositories';
import { HttpDemandesClientRepository } from './repositories/http-demandes-client.repository';
import { HttpDevisRepository } from './repositories/http-devis.repository';
import { HttpFichesPrestatairesRepository } from './repositories/http-fiches-prestataires.repository';
import { HttpProfilClientRepository } from './repositories/http-profil-client.repository';
import { HttpRechercheServicesRepository } from './repositories/http-recherche-services.repository';
import { HttpSequestreRepository } from './repositories/http-sequestre.repository';
import { provideDepotRevue } from '../../revue/data/provide-depot-revue';

/**
 * Liaison des ports de la feature client à leurs implémentations HTTP (fournie par la route de l'espace), dont celui de la
 * revue en double aveugle (#8), commun aux deux espaces.
 */
export function provideDepotsClient(): Provider[] {
  return [
    { provide: RECHERCHE_SERVICES_REPOSITORY, useExisting: HttpRechercheServicesRepository },
    { provide: DEMANDES_CLIENT_REPOSITORY, useExisting: HttpDemandesClientRepository },
    { provide: DEVIS_REPOSITORY, useExisting: HttpDevisRepository },
    { provide: SEQUESTRE_REPOSITORY, useExisting: HttpSequestreRepository },
    { provide: PROFIL_CLIENT_REPOSITORY, useExisting: HttpProfilClientRepository },
    { provide: FICHES_PRESTATAIRES_REPOSITORY, useExisting: HttpFichesPrestatairesRepository },
    ...provideDepotRevue(),
  ];
}
