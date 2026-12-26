import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import {
  MiseAJourProfil,
  ProfilPrestataire,
  StatistiquesPrestataire,
} from '../../domain/models/profil-prestataire.model';
import { ProfilPrestataireRepository } from '../../domain/repositories/prestataire.repositories';
import { ProfilApi, StatistiquesApi, versProfil, versStatistiques } from './contrats-api';

/** Profil du prestataire connecté : l'identité vient du jeton (`/users/me`), jamais du stockage local. */
@Injectable({ providedIn: 'root' })
export class HttpProfilPrestataireRepository implements ProfilPrestataireRepository {
  constructor(private readonly api: ApiService) {}

  monProfil(): Observable<ProfilPrestataire> {
    return this.api.get<ProfilApi>('/users/me').pipe(map(versProfil));
  }

  mettreAJour(miseAJour: MiseAJourProfil): Observable<ProfilPrestataire> {
    const corps = { nom: miseAJour.nom, telephone: miseAJour.telephone, photoUrl: miseAJour.photoUrl };
    return this.api.put<ProfilApi>('/users/me', corps).pipe(map(versProfil));
  }

  mesStatistiques(): Observable<StatistiquesPrestataire> {
    return this.api.get<StatistiquesApi>('/users/me/stats').pipe(map(versStatistiques));
  }
}
