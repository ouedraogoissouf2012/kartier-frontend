import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { Sequestre } from '../../domain/models/sequestre.model';
import { SequestreRepository } from '../../domain/repositories/client.repositories';
import { SequestreApi, versSequestre } from './contrats-api';

/**
 * Séquestre d'une demande (backend #5). Le backend répond 404 tant qu'aucun devis n'est accepté : ce n'est pas un
 * échec, mais l'absence de séquestre (`null`). Les autres refus (403, 409…) restent des erreurs.
 */
@Injectable({ providedIn: 'root' })
export class HttpSequestreRepository implements SequestreRepository {
  constructor(private readonly api: ApiService) {}

  sequestreDe(demandeId: string): Observable<Sequestre | null> {
    return this.api.get<SequestreApi>(this.chemin(demandeId)).pipe(
      map(versSequestre),
      catchError((erreur: unknown) =>
        erreur instanceof HttpErrorResponse && erreur.status === 404 ? of(null) : throwError(() => erreur),
      ),
    );
  }

  liberer(demandeId: string): Observable<Sequestre> {
    return this.api.put<SequestreApi>(`${this.chemin(demandeId)}/liberer`, null).pipe(map(versSequestre));
  }

  private chemin(demandeId: string): string {
    return `/demandes/${encodeURIComponent(demandeId)}/sequestre`;
  }
}
