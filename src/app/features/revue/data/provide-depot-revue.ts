import { Provider } from '@angular/core';
import { REVUES_DEMANDES_REPOSITORY } from '../domain/repositories/revue.repositories';
import { HttpRevuesDemandesRepository } from './repositories/http-revues-demandes.repository';

/**
 * Liaison du port des revues à son implémentation HTTP. Fournie par les racines de composition des espaces client et
 * prestataire (`provideDepotsClient()`, `provideDepotsPrestataire()`) : les deux participants d'une demande l'évaluent.
 */
export function provideDepotRevue(): Provider[] {
  return [{ provide: REVUES_DEMANDES_REPOSITORY, useExisting: HttpRevuesDemandesRepository }];
}
