import { Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Subject, catchError, merge, startWith, switchMap } from 'rxjs';
import { NOTIFICATIONS_REPOSITORY, SIGNAUX_NOTIFICATIONS } from '../domain/repositories/notifications.repositories';

/**
 * Nombre de notifications non lues, pour la pastille du menu des coques (équivalent du `CompteurNotificationsCubit` du
 * client mobile). Lu par `GET /notifications/count`, sans charger la liste :
 * - dès sa création (chargement de la coque) ;
 * - à chaque signal de `SIGNAUX_NOTIFICATIONS` (sondage borné aujourd'hui, Push demain) ;
 * - à la demande (`actualiser`), par exemple après « Tout marquer comme lu » : le serveur fait foi.
 *
 * Seule la dernière lecture demandée compte : une lecture partie plus tôt est abandonnée (`switchMap`), sa réponse ne
 * peut pas livrer un nombre périmé, par exemple d'avant un « Tout marquer comme lu ». Une pastille n'affiche pas
 * d'erreur : en cas d'échec, la dernière valeur connue reste (inconnue, `null`, au tout début).
 *
 * Fourni par chaque coque (`providers` du composant), pas par la route : il vit et meurt avec la coque. Une déconnexion
 * détruit la coque, donc arrête le sondage, alors que l'injecteur d'une route survit à la navigation et garderait le
 * nombre de l'utilisateur précédent.
 */
@Injectable()
export class CompteurNotifications {
  private readonly depot = inject(NOTIFICATIONS_REPOSITORY);
  private readonly demandes = new Subject<void>();
  private readonly valeur = signal<number | null>(null);

  /** Nombre de non lues ; `null` tant qu'aucune lecture n'a abouti. */
  readonly nonLues = this.valeur.asReadonly();

  constructor() {
    merge(this.demandes, inject(SIGNAUX_NOTIFICATIONS).signaux())
      .pipe(
        startWith(undefined),
        switchMap(() => this.depot.nombreNonLues().pipe(catchError(() => EMPTY))),
        takeUntilDestroyed(),
      )
      .subscribe((nombre) => this.valeur.set(nombre));
  }

  /** Relit le nombre sur le serveur. */
  actualiser(): void {
    this.demandes.next();
  }
}
