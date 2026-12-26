import { Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { Observable, forkJoin, map } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { relireErreurBinaire } from '../../../../core/http/erreur-binaire';
import { DecisionKyc, DossierKyc, PieceIdentite } from '../../domain/models/dossier-kyc.model';
import { KycAdminRepository } from '../../domain/repositories/utilisateurs.repositories';
import { DossierKycApi, versDecisionKycApi, versDossierKyc } from './contrats-api';

/** Statuts d'un dossier enregistré (`FiltreDossiersKyc`) : NOT_SUBMITTED n'a pas de dossier. */
const STATUTS_ENREGISTRES = ['PENDING', 'APPROVED', 'REJECTED'] as const;

/**
 * Vérification des pièces d'identité (backend #8, réservé au rôle ADMIN). L'API ne liste les dossiers que statut par
 * statut : les trois listes sont lues ensemble, et l'échec d'une seule fait échouer le tout (un dossier manquant
 * serait sinon présenté comme « non soumis »).
 */
@Injectable({ providedIn: 'root' })
export class HttpKycAdminRepository implements KycAdminRepository {
  constructor(private readonly api: ApiService) {}

  dossiers(): Observable<readonly DossierKyc[]> {
    return forkJoin(
      STATUTS_ENREGISTRES.map((statut) =>
        this.api.get<DossierKycApi[]>('/admin/kyc', new HttpParams().set('statut', statut)),
      ),
    ).pipe(map((listes) => listes.flat().map(versDossierKyc)));
  }

  /** Flux binaire, jamais d'URL : le type est celui que le serveur a reconnu aux octets de la pièce. */
  piece(prestataireId: string): Observable<PieceIdentite> {
    return this.api.fichier(`${this.chemin(prestataireId)}/kyc-document`).pipe(
      map((reponse) => ({
        contenu: reponse.body ?? new Blob([]),
        typeMime: reponse.headers.get('Content-Type') ?? reponse.body?.type ?? '',
      })),
      relireErreurBinaire(),
    );
  }

  decider(prestataireId: string, decision: DecisionKyc): Observable<DossierKyc> {
    return this.api
      .put<DossierKycApi>(`${this.chemin(prestataireId)}/kyc-status`, versDecisionKycApi(decision))
      .pipe(map(versDossierKyc));
  }

  private chemin(prestataireId: string): string {
    return `/admin/users/${encodeURIComponent(prestataireId)}`;
  }
}
