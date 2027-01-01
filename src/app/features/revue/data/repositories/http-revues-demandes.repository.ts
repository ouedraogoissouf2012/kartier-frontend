import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { motifDuRefus } from '../../../../core/http/message-erreur';
import { EchecRevue } from '../../domain/models/echec-revue.model';
import { RevueDemande } from '../../domain/models/revue-demande.model';
import { SaisieRevue } from '../../domain/models/saisie-revue.model';
import { RevuesDemandesRepository } from '../../domain/repositories/revue.repositories';
import { RevueApi, versCorpsNotation, versRevueDemande } from './contrat-revue-api';

/**
 * Revue en double aveugle d'une demande (`RevueDemandeController`, kartier-backend #59) : `GET` et `POST
 * /demandes/{id}/review`. L'acteur est l'utilisateur du jeton ; l'évalué, l'autre participant, est déduit par le serveur.
 * Toute erreur, de transport ou de contrat, est émise en {@link EchecRevue}.
 */
@Injectable({ providedIn: 'root' })
export class HttpRevuesDemandesRepository implements RevuesDemandesRepository {
  constructor(private readonly api: ApiService) {}

  consulter(demandeId: string): Observable<RevueDemande> {
    return this.api.get<RevueApi>(chemin(demandeId)).pipe(
      map((corps) => versRevueDemande(corps, demandeId)),
      catchError((erreur: unknown) => throwError(() => versEchecRevue(erreur))),
    );
  }

  noter(demandeId: string, saisie: SaisieRevue): Observable<RevueDemande> {
    return this.api.post<RevueApi>(chemin(demandeId), versCorpsNotation(saisie)).pipe(
      map((corps) => versRevueDemande(corps, demandeId)),
      catchError((erreur: unknown) => throwError(() => versEchecRevue(erreur))),
    );
  }
}

function chemin(demandeId: string): string {
  return `/demandes/${encodeURIComponent(demandeId)}/review`;
}

/**
 * Nature d'un échec vue par les pages. 403 et 404 se confondent : pour le lecteur, la demande d'autrui est introuvable
 * (le backend répond aujourd'hui 403 pour elle et 404 pour une demande inconnue, kartier-backend #85). Le motif n'est
 * repris que des refus 4xx (`ErrorResponse.message`, rédigé pour l'utilisateur) ; une réponse illisible ou incohérente
 * est un échec inconnu.
 */
function versEchecRevue(erreur: unknown): EchecRevue {
  if (!(erreur instanceof HttpErrorResponse)) {
    return new EchecRevue('INCONNUE');
  }
  switch (erreur.status) {
    case 0:
      return new EchecRevue('HORS_LIGNE');
    case 403:
    case 404:
      return new EchecRevue('INACCESSIBLE');
    case 409:
      return new EchecRevue('CONFLIT', motifDuRefus(erreur));
    case 400:
      return new EchecRevue('SAISIE_REFUSEE', motifDuRefus(erreur));
    default:
      return new EchecRevue('INCONNUE');
  }
}
