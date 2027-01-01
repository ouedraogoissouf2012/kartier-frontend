import { Observable } from 'rxjs';
import { RevueDemande } from '../domain/models/revue-demande.model';
import { SaisieRevue } from '../domain/models/saisie-revue.model';
import { RevuesDemandesRepository } from '../domain/repositories/revue.repositories';
import { AppelsDifferes } from '../../../shared/testing/appels-differes';

/** Double en mémoire du port des revues : chaque appel attend la réponse (ou l'échec) que donne le test. */
export class RevuesDemandesRepositoryFactice implements RevuesDemandesRepository {
  readonly consulterAppels = new AppelsDifferes<[string], RevueDemande>();
  readonly noterAppels = new AppelsDifferes<[string, SaisieRevue], RevueDemande>();

  consulter(demandeId: string): Observable<RevueDemande> {
    return this.consulterAppels.appeler(demandeId);
  }

  noter(demandeId: string, saisie: SaisieRevue): Observable<RevueDemande> {
    return this.noterAppels.appeler(demandeId, saisie);
  }
}
