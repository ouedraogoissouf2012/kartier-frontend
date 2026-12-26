import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { DemandeRecue, StatutCible } from '../../domain/models/demande-recue.model';
import { DemandesRecuesRepository } from '../../domain/repositories/prestataire.repositories';
import { DemandeApi, versDemande } from './contrats-api';

/** Demandes reçues par le prestataire connecté ; le serveur fait autorité sur chaque transition (409 sinon). */
@Injectable({ providedIn: 'root' })
export class HttpDemandesRecuesRepository implements DemandesRecuesRepository {
  constructor(private readonly api: ApiService) {}

  lister(): Observable<readonly DemandeRecue[]> {
    return this.api.get<DemandeApi[]>('/demandes/recues').pipe(map((demandes) => demandes.map(versDemande)));
  }

  changerStatut(demandeId: string, cible: StatutCible): Observable<DemandeRecue> {
    return this.api
      .put<DemandeApi>(`/demandes/${encodeURIComponent(demandeId)}/statut`, { statut: cible })
      .pipe(map(versDemande));
  }
}
