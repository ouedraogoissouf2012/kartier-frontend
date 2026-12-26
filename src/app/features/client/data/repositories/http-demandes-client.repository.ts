import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { DemandeClient, NouvelleDemande } from '../../domain/models/demande-client.model';
import { DemandesClientRepository } from '../../domain/repositories/client.repositories';
import { DemandeApi, versDemande } from './contrats-api';

/** Demandes du client connecté ; le client est celui du jeton, jamais une valeur du corps. */
@Injectable({ providedIn: 'root' })
export class HttpDemandesClientRepository implements DemandesClientRepository {
  constructor(private readonly api: ApiService) {}

  mesDemandes(): Observable<readonly DemandeClient[]> {
    return this.api.get<DemandeApi[]>('/demandes/mes-demandes').pipe(map((demandes) => demandes.map(versDemande)));
  }

  creer(demande: NouvelleDemande): Observable<DemandeClient> {
    const corps = {
      prestataireId: demande.prestataireId,
      categorie: demande.categorie,
      titre: demande.titre,
      description: demande.description,
      adresse: demande.adresse,
    };
    return this.api.post<DemandeApi>('/demandes', corps).pipe(map(versDemande));
  }

  annuler(demandeId: string): Observable<DemandeClient> {
    return this.api
      .put<DemandeApi>(`/demandes/${encodeURIComponent(demandeId)}/statut`, { statut: 'ANNULEE' })
      .pipe(map(versDemande));
  }
}
