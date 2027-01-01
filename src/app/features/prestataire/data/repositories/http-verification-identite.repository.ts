import { Injectable } from '@angular/core';
import { HttpErrorResponse, HttpEvent, HttpEventType } from '@angular/common/http';
import { Observable, catchError, defer, filter, map, throwError } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { messageErreurHttp } from '../../../../core/http/message-erreur';
import { extensionDocument, typeMimeDocument } from '../../../../shared/kyc/type-document-kyc';
import { EchecKyc } from '../../domain/models/echec-kyc.model';
import { PiecePreparee } from '../../domain/models/piece-identite.model';
import { DossierKyc } from '../../domain/models/verification.model';
import {
  EvenementEnvoiPiece,
  VerificationIdentiteRepository,
} from '../../domain/repositories/prestataire.repositories';
import { versDossierKyc } from './contrat-kyc-api';

const CHEMIN = '/prestataires/kyc';

/**
 * Vérification d'identité du prestataire connecté (`KycController`, kartier-backend #8, réservé au rôle PRESTATAIRE) :
 * `GET /prestataires/kyc` et `POST /prestataires/kyc/submit` (multipart, une seule partie `document`). Toute erreur, de
 * transport ou de contrat, est émise en {@link EchecKyc}.
 */
@Injectable({ providedIn: 'root' })
export class HttpVerificationIdentiteRepository implements VerificationIdentiteRepository {
  constructor(private readonly api: ApiService) {}

  monDossier(): Observable<DossierKyc> {
    return this.api.get<unknown>(CHEMIN).pipe(
      map(versDossierKyc),
      catchError((erreur: unknown) => throwError(() => versEchecKyc(erreur))),
    );
  }

  envoyer(piece: PiecePreparee): Observable<EvenementEnvoiPiece> {
    // Formulaire neuf à chaque abonnement : une nouvelle tentative ne réutilise jamais un corps déjà consommé.
    return defer(() => this.api.envoyerFormulaire<unknown>(`${CHEMIN}/submit`, formulaire(piece))).pipe(
      map(versEvenement),
      filter((evenement): evenement is EvenementEnvoiPiece => evenement !== null),
      catchError((erreur: unknown) => throwError(() => versEchecKyc(erreur))),
    );
  }
}

/**
 * Seule partie lue par le serveur : `document`. Son nom est neutre (le nom du fichier choisi peut porter celui du
 * prestataire) et son type, celui du format préparé ; le serveur ignore l'un et l'autre et juge les octets.
 */
function formulaire(piece: PiecePreparee): FormData {
  const corps = new FormData();
  const contenu = new Blob([piece.contenu], { type: typeMimeDocument(piece.format) });
  corps.append('document', contenu, `piece-identite.${extensionDocument(piece.format)}`);
  return corps;
}

/** Part envoyée (rien tant que la taille totale est inconnue), puis le dossier enregistré, qui doit être en attente. */
function versEvenement(evenement: HttpEvent<unknown>): EvenementEnvoiPiece | null {
  if (evenement.type === HttpEventType.UploadProgress) {
    const total = evenement.total ?? 0;
    return total > 0 ? { type: 'progression', part: Math.min(1, Math.max(0, evenement.loaded / total)) } : null;
  }
  if (evenement.type === HttpEventType.Response) {
    const dossier = versDossierKyc(evenement.body);
    if (dossier.statut !== 'PENDING') {
      // Le serveur rend le dossier qu'il vient d'enregistrer : tout autre statut contredit l'envoi.
      throw new Error(`envoi de la pièce : dossier ${dossier.statut} reçu au lieu d’un dossier en attente`);
    }
    return { type: 'enregistree', dossier };
  }
  return null;
}

/**
 * Nature d'un échec vue par les pages. Le motif n'est repris que des refus rédigés pour le prestataire (400, 409, 413 :
 * `ErrorResponse.message`) ; une réponse illisible ou incohérente est un échec inconnu.
 */
function versEchecKyc(erreur: unknown): EchecKyc {
  if (!(erreur instanceof HttpErrorResponse)) {
    return new EchecKyc('INCONNUE');
  }
  switch (erreur.status) {
    case 0:
      return new EchecKyc('HORS_LIGNE');
    case 401:
      return new EchecKyc('SESSION_EXPIREE');
    case 403:
      return new EchecKyc('ACCES_REFUSE');
    case 400:
      return new EchecKyc('PIECE_REFUSEE', motifDuRefus(erreur));
    case 409:
      return new EchecKyc('CONFLIT', motifDuRefus(erreur));
    case 413:
      return new EchecKyc('TROP_VOLUMINEUSE', motifDuRefus(erreur));
    default:
      return new EchecKyc('INCONNUE');
  }
}

function motifDuRefus(erreur: HttpErrorResponse): string | null {
  return messageErreurHttp(erreur, '').trim() || null;
}
