import { Observable } from 'rxjs';
import { Coordonnees } from '../../../shared/geo/coordonnees';
import { Geolocalisation } from '../../../shared/geo/geolocalisation';
import { AppelsDifferes } from '../../../shared/testing/appels-differes';
import { TrustScore } from '../../../shared/trust-score/trust-score.model';
import { DemandeClient, NouvelleDemande } from '../domain/models/demande-client.model';
import { Devis } from '../domain/models/devis.model';
import { FichePrestataire } from '../domain/models/fiche-prestataire.model';
import { MiseAJourProfilClient, ProfilClient } from '../domain/models/profil-client.model';
import { Sequestre } from '../domain/models/sequestre.model';
import { CriteresRecherche, ServiceTrouve } from '../domain/models/service-trouve.model';
import {
  DemandesClientRepository,
  DevisRepository,
  FichesPrestatairesRepository,
  ProfilClientRepository,
  RechercheServicesRepository,
  SequestreRepository,
} from '../domain/repositories/client.repositories';

/** Doubles en mémoire des ports de la feature client : chaque appel attend la réponse que donne le test. */

export class RechercheServicesRepositoryFactice implements RechercheServicesRepository {
  readonly rechercherAppels = new AppelsDifferes<[CriteresRecherche], readonly ServiceTrouve[]>();

  rechercher(criteres: CriteresRecherche): Observable<readonly ServiceTrouve[]> {
    return this.rechercherAppels.appeler(criteres);
  }
}

export class DemandesClientRepositoryFactice implements DemandesClientRepository {
  readonly mesDemandesAppels = new AppelsDifferes<[], readonly DemandeClient[]>();
  readonly creerAppels = new AppelsDifferes<[NouvelleDemande], DemandeClient>();
  readonly annulerAppels = new AppelsDifferes<[string], DemandeClient>();

  mesDemandes(): Observable<readonly DemandeClient[]> {
    return this.mesDemandesAppels.appeler();
  }

  creer(demande: NouvelleDemande): Observable<DemandeClient> {
    return this.creerAppels.appeler(demande);
  }

  annuler(demandeId: string): Observable<DemandeClient> {
    return this.annulerAppels.appeler(demandeId);
  }
}

export class DevisRepositoryFactice implements DevisRepository {
  readonly devisDeAppels = new AppelsDifferes<[string], readonly Devis[]>();
  readonly accepterAppels = new AppelsDifferes<[string], Devis>();
  readonly refuserAppels = new AppelsDifferes<[string], Devis>();

  devisDe(demandeId: string): Observable<readonly Devis[]> {
    return this.devisDeAppels.appeler(demandeId);
  }

  accepter(devisId: string): Observable<Devis> {
    return this.accepterAppels.appeler(devisId);
  }

  refuser(devisId: string): Observable<Devis> {
    return this.refuserAppels.appeler(devisId);
  }
}

export class SequestreRepositoryFactice implements SequestreRepository {
  readonly sequestreDeAppels = new AppelsDifferes<[string], Sequestre | null>();
  readonly libererAppels = new AppelsDifferes<[string], Sequestre>();

  sequestreDe(demandeId: string): Observable<Sequestre | null> {
    return this.sequestreDeAppels.appeler(demandeId);
  }

  liberer(demandeId: string): Observable<Sequestre> {
    return this.libererAppels.appeler(demandeId);
  }
}

export class ProfilClientRepositoryFactice implements ProfilClientRepository {
  readonly monProfilAppels = new AppelsDifferes<[], ProfilClient>();
  readonly mettreAJourAppels = new AppelsDifferes<[MiseAJourProfilClient], ProfilClient>();

  monProfil(): Observable<ProfilClient> {
    return this.monProfilAppels.appeler();
  }

  mettreAJour(miseAJour: MiseAJourProfilClient): Observable<ProfilClient> {
    return this.mettreAJourAppels.appeler(miseAJour);
  }
}

export class FichesPrestatairesRepositoryFactice implements FichesPrestatairesRepository {
  readonly ficheAppels = new AppelsDifferes<[string], FichePrestataire>();
  readonly trustScoreAppels = new AppelsDifferes<[string], TrustScore>();

  fiche(prestataireId: string): Observable<FichePrestataire> {
    return this.ficheAppels.appeler(prestataireId);
  }

  trustScore(prestataireId: string): Observable<TrustScore> {
    return this.trustScoreAppels.appeler(prestataireId);
  }
}

export class GeolocalisationFactice implements Geolocalisation {
  readonly positionAppels = new AppelsDifferes<[], Coordonnees>();

  positionActuelle(): Observable<Coordonnees> {
    return this.positionAppels.appeler();
  }
}
