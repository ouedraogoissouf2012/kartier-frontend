import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { NouveauService, ServicePrestataire } from '../../domain/models/profil-prestataire.model';
import { ServicesPrestataireRepository } from '../../domain/repositories/prestataire.repositories';
import { ProfilApi, versProfil } from './contrats-api';

/**
 * Services du prestataire connecté. Le backend n'a pas de route « mes services » : la liste vient du profil du compte
 * connecté (`/users/me`), dont l'identité est tirée du jeton.
 */
@Injectable({ providedIn: 'root' })
export class HttpServicesPrestataireRepository implements ServicesPrestataireRepository {
  constructor(private readonly api: ApiService) {}

  mesServices(): Observable<readonly ServicePrestataire[]> {
    return this.api.get<ProfilApi>('/users/me').pipe(map((profil) => versProfil(profil).services));
  }

  publier(service: NouveauService): Observable<void> {
    const corps = {
      categorie: service.categorie,
      titre: service.titre,
      description: service.description,
      tarif: service.tarif,
    };
    return this.api.post<unknown>('/services', corps).pipe(map(() => undefined));
  }
}
