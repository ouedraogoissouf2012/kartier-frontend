import { Observable } from 'rxjs';
import { AppelsDifferes } from '../../../shared/testing/appels-differes';
import { Compte } from '../domain/models/compte.model';
import { DecisionKyc, DossierKyc, PieceIdentite } from '../domain/models/dossier-kyc.model';
import { ProfilPublic } from '../domain/models/profil-public.model';
import { ResumeTrustScore } from '../domain/models/trust-score.model';
import {
  ComptesRepository,
  KycAdminRepository,
  ProfilsPublicsRepository,
  TrustScoresRepository,
} from '../domain/repositories/utilisateurs.repositories';

/** Doubles en mémoire des ports de l'administration des utilisateurs : chaque appel attend la réponse que donne le test. */

export class ComptesRepositoryFactice implements ComptesRepository {
  readonly listerAppels = new AppelsDifferes<[], readonly Compte[]>();
  readonly activationAppels = new AppelsDifferes<[string], Compte>();
  readonly verificationAppels = new AppelsDifferes<[string], Compte>();

  lister(): Observable<readonly Compte[]> {
    return this.listerAppels.appeler();
  }

  basculerActivation(compteId: string): Observable<Compte> {
    return this.activationAppels.appeler(compteId);
  }

  basculerVerification(compteId: string): Observable<Compte> {
    return this.verificationAppels.appeler(compteId);
  }
}

export class KycAdminRepositoryFactice implements KycAdminRepository {
  readonly dossiersAppels = new AppelsDifferes<[], readonly DossierKyc[]>();
  readonly pieceAppels = new AppelsDifferes<[string], PieceIdentite>();
  readonly deciderAppels = new AppelsDifferes<[string, DecisionKyc], DossierKyc>();

  dossiers(): Observable<readonly DossierKyc[]> {
    return this.dossiersAppels.appeler();
  }

  piece(prestataireId: string): Observable<PieceIdentite> {
    return this.pieceAppels.appeler(prestataireId);
  }

  decider(prestataireId: string, decision: DecisionKyc): Observable<DossierKyc> {
    return this.deciderAppels.appeler(prestataireId, decision);
  }
}

export class TrustScoresRepositoryFactice implements TrustScoresRepository {
  readonly trustScoreAppels = new AppelsDifferes<[string], ResumeTrustScore>();

  trustScore(prestataireId: string): Observable<ResumeTrustScore> {
    return this.trustScoreAppels.appeler(prestataireId);
  }
}

export class ProfilsPublicsRepositoryFactice implements ProfilsPublicsRepository {
  readonly profilAppels = new AppelsDifferes<[string], ProfilPublic>();

  profil(prestataireId: string): Observable<ProfilPublic> {
    return this.profilAppels.appeler(prestataireId);
  }
}
