import { Provider } from '@angular/core';
import { COHORTES_REPOSITORY } from '../domain/repositories/analytics.repositories';
import { HttpCohortesRepository } from './repositories/http-cohortes.repository';

/**
 * Liaison du port des cohortes à son implémentation HTTP, fournie par la route de la page. Fichier distinct de
 * `provide-depots-analytics.ts` (carte) : chaque page différée n'emporte que son propre adaptateur.
 */
export function provideDepotCohortes(): Provider[] {
  return [{ provide: COHORTES_REPOSITORY, useExisting: HttpCohortesRepository }];
}
