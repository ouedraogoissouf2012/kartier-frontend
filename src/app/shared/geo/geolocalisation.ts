import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { Coordonnees } from './coordonnees';

/** Pourquoi la position de l'appareil n'a pas pu être obtenue. */
export type RaisonPositionIndisponible = 'refusee' | 'indisponible' | 'delai' | 'non-supportee';

/** Erreur émise par `Geolocalisation.positionActuelle()`. */
export class PositionIndisponible extends Error {
  constructor(readonly raison: RaisonPositionIndisponible) {
    super(`Position indisponible (${raison})`);
  }
}

/** Port : position de l'appareil. Les pages en dépendent, jamais de `navigator` (substituable en test). */
export interface Geolocalisation {
  /** Position actuelle de l'appareil : une valeur puis fin, ou une erreur `PositionIndisponible`. */
  positionActuelle(): Observable<Coordonnees>;
}

/** Partie de l'API Geolocation du navigateur dont on a besoin. */
export type ApiGeolocalisation = Pick<Geolocation, 'getCurrentPosition'>;

/**
 * Précision de quartier suffisante (pas de GPS fin, plus rapide et plus économe) ; 10 s au plus ; une position de
 * moins de 5 min est réutilisée.
 */
export const OPTIONS_POSITION: PositionOptions = { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 };

/** Codes de `GeolocationPositionError` : 1 refus, 2 position indisponible, 3 délai dépassé. */
function raisonDe(code: number): RaisonPositionIndisponible {
  switch (code) {
    case 1:
      return 'refusee';
    case 3:
      return 'delai';
    default:
      return 'indisponible';
  }
}

/** Implémentation par l'API Geolocation du navigateur. */
export class GeolocalisationNavigateur implements Geolocalisation {
  constructor(private readonly api: ApiGeolocalisation | undefined) {}

  positionActuelle(): Observable<Coordonnees> {
    return new Observable<Coordonnees>((abonne) => {
      if (this.api === undefined) {
        abonne.error(new PositionIndisponible('non-supportee'));
        return undefined;
      }
      // Une réponse arrivée après le désabonnement (page quittée) est ignorée par l'abonné, déjà fermé.
      this.api.getCurrentPosition(
        (position) => {
          abonne.next({ latitude: position.coords.latitude, longitude: position.coords.longitude });
          abonne.complete();
        },
        (erreur) => abonne.error(new PositionIndisponible(raisonDe(erreur.code))),
        OPTIONS_POSITION,
      );
      return undefined;
    });
  }
}

export const GEOLOCALISATION = new InjectionToken<Geolocalisation>('Geolocalisation', {
  providedIn: 'root',
  factory: () =>
    new GeolocalisationNavigateur(typeof navigator !== 'undefined' && 'geolocation' in navigator ? navigator.geolocation : undefined),
});
