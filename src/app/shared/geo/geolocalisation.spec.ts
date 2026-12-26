import { ApiGeolocalisation, GeolocalisationNavigateur, OPTIONS_POSITION, PositionIndisponible } from './geolocalisation';

/** API Geolocation simulée : le test décide quand et comment le navigateur répond. */
class ApiFactice implements ApiGeolocalisation {
  succes: PositionCallback | null = null;
  echec: PositionErrorCallback | null | undefined = null;
  options: PositionOptions | undefined;
  appels = 0;

  getCurrentPosition(succes: PositionCallback, echec?: PositionErrorCallback | null, options?: PositionOptions): void {
    this.appels += 1;
    this.succes = succes;
    this.echec = echec;
    this.options = options;
  }

  repondre(latitude: number, longitude: number): void {
    this.succes!({ coords: { latitude, longitude } } as GeolocationPosition);
  }

  echouer(code: number): void {
    this.echec!({ code } as GeolocationPositionError);
  }
}

describe('GeolocalisationNavigateur', () => {
  let api: ApiFactice;
  let geo: GeolocalisationNavigateur;

  beforeEach(() => {
    api = new ApiFactice();
    geo = new GeolocalisationNavigateur(api);
  });

  it('ne demande la position qu’à l’abonnement, avec une précision de quartier et un délai borné', () => {
    const position$ = geo.positionActuelle();
    expect(api.appels).toBe(0);
    position$.subscribe();
    expect(api.appels).toBe(1);
    expect(api.options).toEqual(OPTIONS_POSITION);
    expect(OPTIONS_POSITION).toEqual({ enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 });
  });

  it('émet la position de l’appareil puis se termine', () => {
    const recues: unknown[] = [];
    let termine = false;
    geo.positionActuelle().subscribe({ next: (p) => recues.push(p), complete: () => (termine = true) });
    api.repondre(5.36, -3.98);
    expect(recues).toEqual([{ latitude: 5.36, longitude: -3.98 }]);
    expect(termine).toBeTrue();
  });

  for (const [code, raison] of [[1, 'refusee'], [2, 'indisponible'], [3, 'delai']] as const) {
    it(`traduit le code d'erreur ${code} du navigateur en « ${raison} »`, () => {
      let erreur: unknown;
      geo.positionActuelle().subscribe({ error: (e) => (erreur = e) });
      api.echouer(code);
      expect(erreur).toEqual(jasmine.any(PositionIndisponible));
      expect((erreur as PositionIndisponible).raison).toBe(raison);
    });
  }

  it('signale un navigateur sans géolocalisation', () => {
    let erreur: unknown;
    new GeolocalisationNavigateur(undefined).positionActuelle().subscribe({ error: (e) => (erreur = e) });
    expect((erreur as PositionIndisponible).raison).toBe('non-supportee');
  });

  it('ignore une réponse arrivée après le désabonnement (page quittée)', () => {
    const recues: unknown[] = [];
    const abonnement = geo.positionActuelle().subscribe({ next: (p) => recues.push(p), error: (e) => recues.push(e) });
    abonnement.unsubscribe();
    api.repondre(5.36, -3.98);
    api.echouer(1);
    expect(recues).toEqual([]);
  });
});
