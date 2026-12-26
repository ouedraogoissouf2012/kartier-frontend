import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { MiseAJourProfilClient, ProfilClient } from '../../domain/models/profil-client.model';
import { ProfilClientRepository } from '../../domain/repositories/client.repositories';
import { ProfilApi, versProfil } from './contrats-api';

/**
 * Profil du client connecté : l'identité vient du jeton (`/users/me`), jamais du stockage local. La mise à jour
 * n'envoie que le nom et le téléphone : les champs absents (photo, quartier) sont conservés par le backend.
 */
@Injectable({ providedIn: 'root' })
export class HttpProfilClientRepository implements ProfilClientRepository {
  constructor(private readonly api: ApiService) {}

  monProfil(): Observable<ProfilClient> {
    return this.api.get<ProfilApi>('/users/me').pipe(map(versProfil));
  }

  mettreAJour(miseAJour: MiseAJourProfilClient): Observable<ProfilClient> {
    return this.api.put<ProfilApi>('/users/me', { nom: miseAJour.nom, telephone: miseAJour.telephone }).pipe(map(versProfil));
  }
}
