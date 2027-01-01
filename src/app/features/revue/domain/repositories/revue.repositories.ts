import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { RevueDemande } from '../models/revue-demande.model';
import { SaisieRevue } from '../models/saisie-revue.model';

/**
 * Revue en double aveugle des demandes de l'utilisateur connecté, client ou prestataire (kartier-backend #59). Le
 * lecteur est toujours l'utilisateur du jeton, l'évalué toujours l'autre participant, déduit par le serveur : aucun port
 * ne désigne une personne. Les erreurs émises sont des {@link EchecRevue}.
 *
 * L'implémentation HTTP est liée au jeton par les routes des espaces client et prestataire (`provideDepotRevue()`) ;
 * les tests lui substituent un double en mémoire (`testing/`).
 */
export interface RevuesDemandesRepository {
  /** La revue de la demande, telle que le serveur la montre au lecteur. */
  consulter(demandeId: string): Observable<RevueDemande>;
  /** Envoie la note du lecteur ; renvoie la revue telle que le serveur l'a enregistrée. */
  noter(demandeId: string, saisie: SaisieRevue): Observable<RevueDemande>;
}

export const REVUES_DEMANDES_REPOSITORY = new InjectionToken<RevuesDemandesRepository>('RevuesDemandesRepository');
