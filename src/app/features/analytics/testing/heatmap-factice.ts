import { Observable } from 'rxjs';
import { AppelsDifferes } from '../../../shared/testing/appels-differes';
import { Heatmap, PeriodeHeatmap } from '../domain/models/heatmap.model';
import { HeatmapRepository } from '../domain/repositories/analytics.repositories';

/** Double en mémoire du port de la heatmap : chaque lecture attend la réponse (ou l'échec) que donne le test. */
export class HeatmapRepositoryFactice implements HeatmapRepository {
  readonly appels = new AppelsDifferes<[PeriodeHeatmap], Heatmap>();

  heatmap(periode: PeriodeHeatmap): Observable<Heatmap> {
    return this.appels.appeler(periode);
  }
}
