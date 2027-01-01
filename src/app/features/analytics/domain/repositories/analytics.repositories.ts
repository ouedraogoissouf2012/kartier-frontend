import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { RetentionCohortes } from '../models/cohortes.model';
import { Heatmap, PeriodeHeatmap } from '../models/heatmap.model';
import { PlageCohortes } from '../models/plage-cohortes.model';

/**
 * Ports des statistiques d'administration : les pages dépendent de ces interfaces, jamais de l'API. L'implémentation
 * HTTP (`data/repositories`) est liée au jeton par la route de la page (`provideDepotsAnalytics` pour la carte,
 * `provideDepotCohortes` pour les cohortes) ; les tests lui substituent un double en mémoire (`testing/`).
 * L'administrateur est celui du jeton : aucun port ne prend son identifiant.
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

/** Rétention des cohortes mensuelles d'inscrits (`GET /admin/analytics/cohorts`, backend #17, ADR 0006). */
export interface CohortesRepository {
  /**
   * Cohortes de la plage, du plus ancien au plus récent mois, servies par le cache du serveur jusqu'à `valableJusqua`.
   * `null` : la plage par défaut du serveur (les 12 mois qui finissent au mois en cours de SON horloge). Échoue avec un
   * `EchecCohortes`, jamais avec une erreur HTTP brute.
   */
  cohortes(plage: PlageCohortes | null): Observable<RetentionCohortes>;
}

export const COHORTES_REPOSITORY = new InjectionToken<CohortesRepository>('CohortesRepository');
