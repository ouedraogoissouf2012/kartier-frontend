import { Provider } from '@angular/core';
import { HEATMAP_REPOSITORY } from '../domain/repositories/analytics.repositories';
import { HttpHeatmapRepository } from './repositories/http-heatmap.repository';

/** Liaison des ports des statistiques d'administration à leurs implémentations HTTP (fournie par la route de la page). */
export function provideDepotsAnalytics(): Provider[] {
  return [{ provide: HEATMAP_REPOSITORY, useExisting: HttpHeatmapRepository }];
}
