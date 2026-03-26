import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpParams } from '@angular/common/http';
import { ApiService } from '../../../../core/http/api.service';
import { ServiceOffert, CategorieService } from '../../domain/models/service.model';

@Injectable({ providedIn: 'root' })
export class ServiceRepository {
  constructor(private api: ApiService) {}

  searchNearby(
    lat: number,
    lon: number,
    rayon = 5,
    categorie?: CategorieService
  ): Observable<ServiceOffert[]> {
    let params = new HttpParams()
      .set('lat', lat)
      .set('lon', lon)
      .set('rayon', rayon);

    if (categorie) {
      params = params.set('categorie', categorie);
    }

    return this.api.get<ServiceOffert[]>('/services/search', params);
  }
}
