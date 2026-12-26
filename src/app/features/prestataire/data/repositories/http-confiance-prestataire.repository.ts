import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { TrustScoreApi, versTrustScore } from '../../../../shared/trust-score/trust-score-api';
import { TrustScore } from '../../../../shared/trust-score/trust-score.model';
import { DossierKyc } from '../../domain/models/verification.model';
import { ConfiancePrestataireRepository } from '../../domain/repositories/prestataire.repositories';
import { DossierKycApi, versDossierKyc } from './contrats-api';

/** Trust Score (backend #6) et dossier KYC (backend #8, réservé au rôle PRESTATAIRE). */
@Injectable({ providedIn: 'root' })
export class HttpConfiancePrestataireRepository implements ConfiancePrestataireRepository {
  constructor(private readonly api: ApiService) {}

  trustScore(prestataireId: string): Observable<TrustScore> {
    return this.api
      .get<TrustScoreApi>(`/prestataires/${encodeURIComponent(prestataireId)}/trust-score`)
      .pipe(map(versTrustScore));
  }

  monDossierKyc(): Observable<DossierKyc> {
    return this.api.get<DossierKycApi>('/prestataires/kyc').pipe(map(versDossierKyc));
  }
}
