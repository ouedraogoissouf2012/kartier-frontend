import { Observable } from 'rxjs';
import { AppelsDifferes } from '../../../shared/testing/appels-differes';
import { RetentionCohortes } from '../domain/models/cohortes.model';
import { PlageCohortes } from '../domain/models/plage-cohortes.model';
import { CohortesRepository } from '../domain/repositories/analytics.repositories';

/** Double en mémoire du port des cohortes : chaque lecture attend la réponse (ou l'échec) que donne le test. */
export class CohortesRepositoryFactice implements CohortesRepository {
  readonly appels = new AppelsDifferes<[PlageCohortes | null], RetentionCohortes>();

  cohortes(plage: PlageCohortes | null): Observable<RetentionCohortes> {
    return this.appels.appeler(plage);
  }
}
