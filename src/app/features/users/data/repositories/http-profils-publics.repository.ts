import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { ProfilPublic } from '../../domain/models/profil-public.model';
import { ProfilsPublicsRepository } from '../../domain/repositories/utilisateurs.repositories';
import { ProfilPublicApi, versProfilPublic } from './contrats-api';

/** Profil public d'un prestataire (`GET /users/{id}/profile`). */
@Injectable({ providedIn: 'root' })
export class HttpProfilsPublicsRepository implements ProfilsPublicsRepository {
  constructor(private readonly api: ApiService) {}

  profil(prestataireId: string): Observable<ProfilPublic> {
    return this.api.get<ProfilPublicApi>(`/users/${encodeURIComponent(prestataireId)}/profile`).pipe(map(versProfilPublic));
  }
}
