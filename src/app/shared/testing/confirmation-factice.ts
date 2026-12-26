import { Observable } from 'rxjs';
import { DemandeConfirmation } from '../confirmation/confirmation';
import { AppelsDifferes } from './appels-differes';

/** Double de `Confirmation` : chaque demande attend la réponse (confirmer ou non) que donne le test. */
export class ConfirmationFactice {
  readonly demandes = new AppelsDifferes<[DemandeConfirmation], boolean>();

  demander(demande: DemandeConfirmation): Observable<boolean> {
    return this.demandes.appeler(demande);
  }
}
