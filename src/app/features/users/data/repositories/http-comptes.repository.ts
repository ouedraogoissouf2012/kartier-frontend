import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { Compte } from '../../domain/models/compte.model';
import { ComptesRepository } from '../../domain/repositories/utilisateurs.repositories';
import { CompteApi, versCompte } from './contrats-api';

/** Comptes de la plateforme (`/admin/users`, réservé au rôle ADMIN). Les bascules n'ont pas de corps. */
@Injectable({ providedIn: 'root' })
export class HttpComptesRepository implements ComptesRepository {
  constructor(private readonly api: ApiService) {}

  lister(): Observable<readonly Compte[]> {
    return this.api.get<CompteApi[]>('/admin/users').pipe(map((comptes) => comptes.map(versCompte)));
  }

  basculerActivation(compteId: string): Observable<Compte> {
    return this.api.put<CompteApi>(`${this.chemin(compteId)}/toggle-actif`, null).pipe(map(versCompte));
  }

  basculerVerification(compteId: string): Observable<Compte> {
    return this.api.put<CompteApi>(`${this.chemin(compteId)}/toggle-verifie`, null).pipe(map(versCompte));
  }

  private chemin(compteId: string): string {
    return `/admin/users/${encodeURIComponent(compteId)}`;
  }
}
