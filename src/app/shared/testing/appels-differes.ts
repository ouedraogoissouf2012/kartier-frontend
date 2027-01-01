import { Observable, Subject } from 'rxjs';

/**
 * Appels à un port, chacun en attente de la réponse que le test décide de donner (ou de refuser), au moment qu'il
 * choisit : comme une vraie requête HTTP, rien n'est émis pendant l'appel. Un double synchrone (`of(...)`) masquerait
 * l'état « chargement » et les courses entre deux réponses.
 */
export class AppelsDifferes<A extends readonly unknown[], T> {
  private readonly appels: { readonly args: A; readonly sujet: Subject<T> }[] = [];

  appeler(...args: A): Observable<T> {
    const sujet = new Subject<T>();
    this.appels.push({ args, sujet });
    return sujet.asObservable();
  }

  get nombre(): number {
    return this.appels.length;
  }

  /** Arguments du n-ième appel (le dernier par défaut). */
  parametres(indice = this.appels.length - 1): A {
    return this.appel(indice).args;
  }

  /** Répond au n-ième appel (le dernier par défaut) puis le termine. */
  repondre(valeur: T, indice = this.appels.length - 1): void {
    const { sujet } = this.appel(indice);
    sujet.next(valeur);
    sujet.complete();
  }

  /** Émet une valeur sur le n-ième appel (le dernier par défaut) SANS le terminer : flux de progression. */
  emettre(valeur: T, indice = this.appels.length - 1): void {
    this.appel(indice).sujet.next(valeur);
  }

  /** Vrai tant que l'appelant écoute encore le n-ième appel : faux s'il s'est désabonné (requête abandonnée). */
  ecoute(indice = this.appels.length - 1): boolean {
    return this.appel(indice).sujet.observed;
  }

  /** Fait échouer le n-ième appel (le dernier par défaut). */
  echouer(erreur: unknown, indice = this.appels.length - 1): void {
    this.appel(indice).sujet.error(erreur);
  }

  private appel(indice: number): { readonly args: A; readonly sujet: Subject<T> } {
    const appel = this.appels[indice];
    if (appel === undefined) {
      throw new Error(`Aucun appel n°${indice} (appels reçus : ${this.appels.length}).`);
    }
    return appel;
  }
}
