import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { Heatmap, PeriodeHeatmap } from '../models/heatmap.model';

/**
 * Ports des statistiques d'administration : les pages dépendent de ces interfaces, jamais de l'API. L'implémentation
 * HTTP (`data/repositories`) est liée au jeton par la route de la page (`provideDepotsAnalytics`) ; les tests lui
 * substituent un double en mémoire (`testing/`). L'administrateur est celui du jeton : aucun port ne prend son
 * identifiant.
 */

/** Heatmap des demandes par quartier (`GET /admin/analytics/heatmap`, backend #15). */
export interface HeatmapRepository {
  /**
   * Heatmap de la période, servie par le cache du serveur jusqu'à `valableJusqua`. Échoue avec un `EchecHeatmap`,
   * jamais avec une erreur HTTP brute.
   */
  heatmap(periode: PeriodeHeatmap): Observable<Heatmap>;
}

export const HEATMAP_REPOSITORY = new InjectionToken<HeatmapRepository>('HeatmapRepository');
