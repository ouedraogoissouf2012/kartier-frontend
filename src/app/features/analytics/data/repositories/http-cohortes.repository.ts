import { Injectable } from '@angular/core';
import { HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { RetentionCohortes } from '../../domain/models/cohortes.model';
import { EchecCohortes } from '../../domain/models/echec-cohortes.model';
import { ecrireMois } from '../../domain/models/mois.model';
import { PlageCohortes, memePlage } from '../../domain/models/plage-cohortes.model';
import { CohortesRepository } from '../../domain/repositories/analytics.repositories';
import { ContratCohortesInvalide, versRetentionCohortes } from './contrat-cohortes-api';

/** Code stable du refus d'une plage (`CodeRefus.PLAGE_COHORTES_INVALIDE`, backend #94). */
const CODE_PLAGE_INVALIDE = 'PLAGE_COHORTES_INVALIDE';

/** Forme d'un identifiant de corrélation montrable (UUID du serveur) : rien d'autre n'est jamais affiché. */
const REFERENCE = /^[0-9A-Za-z-]{1,64}$/;

/**
 * Rétention des cohortes (`GET /admin/analytics/cohorts`, réservée aux administrateurs actifs). Traduit la réponse
 * (décodage strict) et chaque échec en `EchecCohortes`, d'après le statut et le CODE stable du corps `ErrorResponse`
 * (jamais d'après le texte du message) : la page ne voit jamais d'erreur HTTP brute.
 */
@Injectable({ providedIn: 'root' })
export class HttpCohortesRepository implements CohortesRepository {
  constructor(private readonly api: ApiService) {}

  cohortes(plage: PlageCohortes | null): Observable<RetentionCohortes> {
    const params =
      plage === null ? undefined : new HttpParams().set('depuis', ecrireMois(plage.depuis)).set('jusqua', ecrireMois(plage.jusqua));
    return this.api.get<unknown>('/admin/analytics/cohorts', params).pipe(
      map((corps) => {
        const retention = versRetentionCohortes(corps);
        if (plage !== null && !memePlage(retention.plage, plage)) {
          throw new ContratCohortesInvalide('depuis/jusqua', 'la plage demandée');
        }
        return retention;
      }),
      catchError((erreur: unknown) => throwError(() => echecDe(erreur))),
    );
  }
}

function echecDe(erreur: unknown): EchecCohortes {
  if (!(erreur instanceof HttpErrorResponse)) {
    // Échec pendant la lecture d'une réponse reçue (hors contrat) : rien n'est affiché à moitié.
    return { type: 'REPONSE_ILLISIBLE' };
  }
  const statut = erreur.status;
  if (statut === 0) {
    return { type: 'HORS_LIGNE' };
  }
  if (statut >= 200 && statut < 300) {
    // Statut de succès mais corps illisible (JSON invalide, page d'un intermédiaire).
    return { type: 'REPONSE_ILLISIBLE' };
  }
  if (statut === 401 || statut === 403) {
    return { type: 'ACCES_REFUSE', motif: champTexte(erreur.error, 'message') };
  }
  if (statut >= 400 && statut < 500) {
    const motif = champTexte(erreur.error, 'message');
    return champTexte(erreur.error, 'code') === CODE_PLAGE_INVALIDE ? { type: 'PLAGE_REFUSEE', motif } : { type: 'REFUSEE', motif };
  }
  return { type: 'INDISPONIBLE', reference: reference(erreur) };
}

/** Référence de l'erreur pour le support : `correlationId` du corps, sinon l'en-tête `X-Correlation-Id`. */
function reference(erreur: HttpErrorResponse): string | null {
  const candidate = champTexte(erreur.error, 'correlationId') ?? erreur.headers?.get('X-Correlation-Id')?.trim() ?? null;
  return candidate !== null && REFERENCE.test(candidate) ? candidate : null;
}

/** Champ texte non vide d'un corps d'erreur JSON (`ErrorResponse`), nettoyé ; `null` sinon. */
function champTexte(corps: unknown, champ: 'code' | 'message' | 'correlationId'): string | null {
  if (typeof corps !== 'object' || corps === null) {
    return null;
  }
  const valeur = (corps as Record<string, unknown>)[champ];
  return typeof valeur === 'string' && valeur.trim() !== '' ? valeur.trim() : null;
}
