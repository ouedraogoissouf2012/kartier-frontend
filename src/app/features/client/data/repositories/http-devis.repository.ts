import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { Devis } from '../../domain/models/devis.model';
import { DevisRepository } from '../../domain/repositories/client.repositories';
import { DevisApi, versDevis } from './contrats-api';

/** Devis d'une demande (backend #49) : accepter et refuser n'ont pas de corps, l'acteur est celui du jeton. */
@Injectable({ providedIn: 'root' })
export class HttpDevisRepository implements DevisRepository {
  constructor(private readonly api: ApiService) {}

  devisDe(demandeId: string): Observable<readonly Devis[]> {
    return this.api
      .get<DevisApi[]>(`/demandes/${encodeURIComponent(demandeId)}/devis`)
      .pipe(map((devis) => devis.map(versDevis)));
  }

  accepter(devisId: string): Observable<Devis> {
    return this.api.put<DevisApi>(`/devis/${encodeURIComponent(devisId)}/accepter`, null).pipe(map(versDevis));
  }

  refuser(devisId: string): Observable<Devis> {
    return this.api.put<DevisApi>(`/devis/${encodeURIComponent(devisId)}/refuser`, null).pipe(map(versDevis));
  }
}
