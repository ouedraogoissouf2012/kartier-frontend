import { Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { CriteresRecherche, ServiceTrouve } from '../../domain/models/service-trouve.model';
import { RechercheServicesRepository } from '../../domain/repositories/client.repositories';
import { ServiceTrouveApi, versServiceTrouve } from './contrats-api';

/** Recherche de services à proximité (`GET /services/search`) : le serveur filtre, note et classe. */
@Injectable({ providedIn: 'root' })
export class HttpRechercheServicesRepository implements RechercheServicesRepository {
  constructor(private readonly api: ApiService) {}

  rechercher(criteres: CriteresRecherche): Observable<readonly ServiceTrouve[]> {
    let parametres = new HttpParams()
      .set('lat', criteres.position.latitude)
      .set('lon', criteres.position.longitude)
      .set('rayon', criteres.rayonKm);
    if (criteres.categorie !== null) {
      parametres = parametres.set('categorie', criteres.categorie);
    }
    return this.api
      .get<ServiceTrouveApi[]>('/services/search', parametres)
      .pipe(map((services) => services.map(versServiceTrouve)));
  }
}
