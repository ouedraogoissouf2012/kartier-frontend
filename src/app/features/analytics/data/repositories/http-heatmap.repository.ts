import { Injectable } from '@angular/core';
import { HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { messageErreurHttp } from '../../../../core/http/message-erreur';
import { EchecHeatmap } from '../../domain/models/echec-heatmap.model';
import { Heatmap, PeriodeHeatmap } from '../../domain/models/heatmap.model';
import { HeatmapRepository } from '../../domain/repositories/analytics.repositories';
import { ContratHeatmapInvalide, versHeatmap } from './contrat-heatmap-api';

/**
 * Heatmap des demandes (`GET /admin/analytics/heatmap?periode=…`, réservée aux administrateurs actifs). Traduit la
 * réponse (décodage strict) et chaque échec en `EchecHeatmap` : la page ne voit jamais d'erreur HTTP brute.
 */
@Injectable({ providedIn: 'root' })
export class HttpHeatmapRepository implements HeatmapRepository {
  constructor(private readonly api: ApiService) {}

  heatmap(periode: PeriodeHeatmap): Observable<Heatmap> {
    return this.api.get<unknown>('/admin/analytics/heatmap', new HttpParams().set('periode', periode)).pipe(
      map((corps) => {
        const heatmap = versHeatmap(corps);
        if (heatmap.periode !== periode) {
          throw new ContratHeatmapInvalide('periode', `la période demandée (${periode})`);
        }
        return heatmap;
      }),
      catchError((erreur: unknown) => throwError(() => echecDe(erreur))),
    );
  }
}

function echecDe(erreur: unknown): EchecHeatmap {
  if (!(erreur instanceof HttpErrorResponse)) {
    // Échec pendant la lecture d'une réponse reçue (hors contrat) : rien n'est affiché à moitié.
    return { type: 'REPONSE_ILLISIBLE' };
  }
  if (erreur.status === 0) {
    return { type: 'HORS_LIGNE' };
  }
  if (erreur.status >= 200 && erreur.status < 300) {
    // Statut de succès mais corps illisible (JSON invalide, page d'un intermédiaire).
    return { type: 'REPONSE_ILLISIBLE' };
  }
  if (erreur.status === 401 || erreur.status === 403) {
    return { type: 'ACCES_REFUSE', motif: motif(erreur) };
  }
  if (erreur.status >= 400 && erreur.status < 500) {
    return { type: 'REFUSEE', motif: motif(erreur) };
  }
  return { type: 'INDISPONIBLE' };
}

/** Message d'un refus (4xx) rédigé par le serveur pour l'utilisateur ; `null` s'il n'en donne pas. */
function motif(erreur: HttpErrorResponse): string | null {
  const message = messageErreurHttp(erreur, '').trim();
  return message === '' ? null : message;
}
