import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { ResumeTrustScore } from '../../domain/models/trust-score.model';
import { TrustScoresRepository } from '../../domain/repositories/utilisateurs.repositories';
import { TrustScoreApi, versResumeTrustScore } from './contrats-api';

/** Trust Score d'un prestataire (backend #6) : aucun endpoint groupé, une lecture par prestataire. */
@Injectable({ providedIn: 'root' })
export class HttpTrustScoresRepository implements TrustScoresRepository {
  constructor(private readonly api: ApiService) {}

  trustScore(prestataireId: string): Observable<ResumeTrustScore> {
    return this.api
      .get<TrustScoreApi>(`/prestataires/${encodeURIComponent(prestataireId)}/trust-score`)
      .pipe(map(versResumeTrustScore));
  }
}
