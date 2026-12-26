import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { TrustScoreApi, versTrustScore } from '../../../../shared/trust-score/trust-score-api';
import { TrustScore } from '../../../../shared/trust-score/trust-score.model';
import { FichePrestataire } from '../../domain/models/fiche-prestataire.model';
import { FichesPrestatairesRepository } from '../../domain/repositories/client.repositories';
import { FichePrestataireApi, versFichePrestataire } from './contrats-api';

/** Fiche publique (`GET /users/{id}/profile`) et Trust Score (`GET /prestataires/{id}/trust-score`) d'un prestataire. */
@Injectable({ providedIn: 'root' })
export class HttpFichesPrestatairesRepository implements FichesPrestatairesRepository {
  constructor(private readonly api: ApiService) {}

  fiche(prestataireId: string): Observable<FichePrestataire> {
    return this.api
      .get<FichePrestataireApi>(`/users/${encodeURIComponent(prestataireId)}/profile`)
      .pipe(map(versFichePrestataire));
  }

  trustScore(prestataireId: string): Observable<TrustScore> {
    return this.api
      .get<TrustScoreApi>(`/prestataires/${encodeURIComponent(prestataireId)}/trust-score`)
      .pipe(map(versTrustScore));
  }
}
