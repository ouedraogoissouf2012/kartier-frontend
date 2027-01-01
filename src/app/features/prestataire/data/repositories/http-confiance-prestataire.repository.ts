import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { TrustScoreApi, versTrustScore } from '../../../../shared/trust-score/trust-score-api';
import { TrustScore } from '../../../../shared/trust-score/trust-score.model';
import { ConfiancePrestataireRepository } from '../../domain/repositories/prestataire.repositories';

/** Trust Score (backend #6). Le dossier KYC a son propre port (`HttpVerificationIdentiteRepository`). */
@Injectable({ providedIn: 'root' })
export class HttpConfiancePrestataireRepository implements ConfiancePrestataireRepository {
  constructor(private readonly api: ApiService) {}

  trustScore(prestataireId: string): Observable<TrustScore> {
    return this.api
      .get<TrustScoreApi>(`/prestataires/${encodeURIComponent(prestataireId)}/trust-score`)
      .pipe(map(versTrustScore));
  }
}
