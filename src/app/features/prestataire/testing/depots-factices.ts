import { Observable } from 'rxjs';
import { DemandeRecue, StatutCible } from '../domain/models/demande-recue.model';
import {
  MiseAJourProfil,
  NouveauService,
  ProfilPrestataire,
  ServicePrestataire,
  StatistiquesPrestataire,
} from '../domain/models/profil-prestataire.model';
import { TrustScore } from '../../../shared/trust-score/trust-score.model';
import { DossierKyc } from '../domain/models/verification.model';
import { PiecePreparee } from '../domain/models/piece-identite.model';
import {
  ConfiancePrestataireRepository,
  DemandesRecuesRepository,
  EvenementEnvoiPiece,
  PreparateurPiece,
  ProfilPrestataireRepository,
  ServicesPrestataireRepository,
  VerificationIdentiteRepository,
} from '../domain/repositories/prestataire.repositories';
import { AppelsDifferes } from '../../../shared/testing/appels-differes';

/** Doubles en mémoire des ports de la feature prestataire : chaque appel attend la réponse que donne le test. */

export class ProfilPrestataireRepositoryFactice implements ProfilPrestataireRepository {
  readonly monProfilAppels = new AppelsDifferes<[], ProfilPrestataire>();
  readonly mettreAJourAppels = new AppelsDifferes<[MiseAJourProfil], ProfilPrestataire>();
  readonly statistiquesAppels = new AppelsDifferes<[], StatistiquesPrestataire>();

  monProfil(): Observable<ProfilPrestataire> {
    return this.monProfilAppels.appeler();
  }

  mettreAJour(miseAJour: MiseAJourProfil): Observable<ProfilPrestataire> {
    return this.mettreAJourAppels.appeler(miseAJour);
  }

  mesStatistiques(): Observable<StatistiquesPrestataire> {
    return this.statistiquesAppels.appeler();
  }
}

export class ConfiancePrestataireRepositoryFactice implements ConfiancePrestataireRepository {
  readonly trustScoreAppels = new AppelsDifferes<[string], TrustScore>();

  trustScore(prestataireId: string): Observable<TrustScore> {
    return this.trustScoreAppels.appeler(prestataireId);
  }
}

/** Les erreurs à donner sont des `EchecKyc`, comme celles de l'adaptateur HTTP. */
export class VerificationIdentiteRepositoryFactice implements VerificationIdentiteRepository {
  readonly monDossierAppels = new AppelsDifferes<[], DossierKyc>();
  /** `emettre` pour la progression, `repondre` pour le dossier enregistré (puis fin du flux). */
  readonly envoyerAppels = new AppelsDifferes<[PiecePreparee], EvenementEnvoiPiece>();

  monDossier(): Observable<DossierKyc> {
    return this.monDossierAppels.appeler();
  }

  envoyer(piece: PiecePreparee): Observable<EvenementEnvoiPiece> {
    return this.envoyerAppels.appeler(piece);
  }
}

/** Les erreurs à donner sont des `EchecPiece`, comme celles du préparateur du navigateur. */
export class PreparateurPieceFactice implements PreparateurPiece {
  readonly preparerAppels = new AppelsDifferes<[File], PiecePreparee>();

  preparer(fichier: File): Observable<PiecePreparee> {
    return this.preparerAppels.appeler(fichier);
  }
}

export class ServicesPrestataireRepositoryFactice implements ServicesPrestataireRepository {
  readonly mesServicesAppels = new AppelsDifferes<[], readonly ServicePrestataire[]>();
  readonly publierAppels = new AppelsDifferes<[NouveauService], void>();

  mesServices(): Observable<readonly ServicePrestataire[]> {
    return this.mesServicesAppels.appeler();
  }

  publier(service: NouveauService): Observable<void> {
    return this.publierAppels.appeler(service);
  }
}

export class DemandesRecuesRepositoryFactice implements DemandesRecuesRepository {
  readonly listerAppels = new AppelsDifferes<[], readonly DemandeRecue[]>();
  readonly changerStatutAppels = new AppelsDifferes<[string, StatutCible], DemandeRecue>();

  lister(): Observable<readonly DemandeRecue[]> {
    return this.listerAppels.appeler();
  }

  changerStatut(demandeId: string, cible: StatutCible): Observable<DemandeRecue> {
    return this.changerStatutAppels.appeler(demandeId, cible);
  }
}
