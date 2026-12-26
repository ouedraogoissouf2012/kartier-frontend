import { TestBed } from '@angular/core/testing';
import { HttpBackend, HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { throwError } from 'rxjs';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../../environments/environment';
import { EchecHeatmap } from '../../domain/models/echec-heatmap.model';
import { Heatmap, PeriodeHeatmap } from '../../domain/models/heatmap.model';
import { HttpHeatmapRepository } from './http-heatmap.repository';

const URL = `${environment.apiUrl}/admin/analytics/heatmap`;

function corps(periode: PeriodeHeatmap): Record<string, unknown> {
  return {
    periode,
    debut: '2026-11-26T10:00:00',
    calculeLe: '2026-12-26T10:00:00',
    valableJusqua: '2026-12-26T11:00:00',
    regles: { noteSatisfaisante: 4, notesMinimales: 5 },
    couverture: { demandes: 1, rattachees: 1, sansCoordonnees: 0, horsZone: 0 },
    quartiers: [
      {
        quartierId: 'q1', nom: 'Angré', ville: 'Abidjan', latitude: 5.395, longitude: -3.989, rayonKm: 2,
        demandes: 1, categorieDominante: 'MENAGE', categories: [{ categorie: 'MENAGE', demandes: 1 }],
        satisfaction: { statut: 'NON_CALCULE', taux: null, notes: 0, notesSatisfaisantes: null },
      },
    ],
  };
}

describe('HttpHeatmapRepository', () => {
  let depot: HttpHeatmapRepository;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    depot = TestBed.inject(HttpHeatmapRepository);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  /** Lit la heatmap de la période et renvoie le résultat ou l'échec reçu. */
  function lire(periode: PeriodeHeatmap): { heatmap: Heatmap | null; echec: unknown } {
    const resultat: { heatmap: Heatmap | null; echec: unknown } = { heatmap: null, echec: null };
    depot.heatmap(periode).subscribe({ next: (h) => (resultat.heatmap = h), error: (e: unknown) => (resultat.echec = e) });
    return resultat;
  }

  for (const periode of ['7j', '30j', '90j'] as const) {
    it(`demande la période ${periode} au serveur, en paramètre de requête, et traduit la réponse`, () => {
      const resultat = lire(periode);
      const requete = http.expectOne((r) => r.url === URL);
      expect(requete.request.method).toBe('GET');
      expect(requete.request.params.keys()).toEqual(['periode']);
      expect(requete.request.params.get('periode')).toBe(periode);
      expect(requete.request.body).toBeNull();
      requete.flush(corps(periode));

      expect(resultat.echec).toBeNull();
      expect(resultat.heatmap?.periode).toBe(periode);
      expect(resultat.heatmap?.quartiers.map((q) => q.nom)).toEqual(['Angré']);
    });
  }

  /** Fait échouer la lecture avec la réponse donnée et renvoie l'échec reçu par l'appelant. */
  function echecPour(repondre: (requete: ReturnType<HttpTestingController['expectOne']>) => void): unknown {
    const resultat = lire('7j');
    repondre(http.expectOne((r) => r.url === URL));
    expect(resultat.heatmap).toBeNull();
    return resultat.echec;
  }

  it('serveur injoignable (statut 0) : HORS_LIGNE', () => {
    expect(echecPour((r) => r.error(new ProgressEvent('error'), { status: 0, statusText: 'Unknown Error' }))).toEqual({
      type: 'HORS_LIGNE',
    } satisfies EchecHeatmap);
  });

  it('403 (rôle non administrateur, compte désactivé) : ACCES_REFUSE avec le motif du serveur', () => {
    const echec = echecPour((r) =>
      r.flush({ status: 403, code: 'COMPTE_DESACTIVE', message: 'Compte désactivé' }, { status: 403, statusText: 'Forbidden' }),
    );
    expect(echec).toEqual({ type: 'ACCES_REFUSE', motif: 'Compte désactivé' } satisfies EchecHeatmap);
  });

  it('403 sans corps (aucun jeton, backend #90) et 401 : ACCES_REFUSE sans motif', () => {
    expect(echecPour((r) => r.flush(null, { status: 403, statusText: 'Forbidden' }))).toEqual({ type: 'ACCES_REFUSE', motif: null });
    expect(echecPour((r) => r.flush('', { status: 401, statusText: 'Unauthorized' }))).toEqual({ type: 'ACCES_REFUSE', motif: null });
  });

  it('autre refus (400 période) : REFUSEE avec le motif du serveur', () => {
    const echec = echecPour((r) =>
      r.flush(
        { status: 400, code: 'PERIODE_INVALIDE', message: 'Période invalide : valeurs acceptées 7j, 30j, 90j' },
        { status: 400, statusText: 'Bad Request' },
      ),
    );
    expect(echec).toEqual({ type: 'REFUSEE', motif: 'Période invalide : valeurs acceptées 7j, 30j, 90j' });
  });

  it('erreur du serveur (5xx) : INDISPONIBLE, sans jamais garder son message', () => {
    const echec = echecPour((r) =>
      r.flush({ status: 500, message: 'NullPointerException at com.kartier…' }, { status: 500, statusText: 'Server Error' }),
    );
    expect(echec).toEqual({ type: 'INDISPONIBLE' });
    expect(echecPour((r) => r.flush(null, { status: 503, statusText: 'Unavailable' }))).toEqual({ type: 'INDISPONIBLE' });
  });

  it('réponse hors contrat : REPONSE_ILLISIBLE', () => {
    const invalide = { ...corps('7j'), couverture: null };
    expect(echecPour((r) => r.flush(invalide))).toEqual({ type: 'REPONSE_ILLISIBLE' });
    expect(echecPour((r) => r.flush('<html>proxy</html>'))).toEqual({ type: 'REPONSE_ILLISIBLE' });
  });

  it('une réponse pour une autre période que celle demandée est refusée (REPONSE_ILLISIBLE)', () => {
    expect(echecPour((r) => r.flush(corps('90j')))).toEqual({ type: 'REPONSE_ILLISIBLE' });
  });
});

/**
 * Corps illisible malgré un statut 200 : `HttpClient` le signale par une `HttpErrorResponse` de statut 200 (JSON invalide,
 * page d'un intermédiaire). `HttpTestingController` ne sait pas le produire : un faux `HttpBackend` le fait.
 */
describe('HttpHeatmapRepository — JSON invalide avec un statut 200', () => {
  it('REPONSE_ILLISIBLE, jamais HORS_LIGNE ni INDISPONIBLE', () => {
    const backend: HttpBackend = {
      handle: () =>
        throwError(() => new HttpErrorResponse({ status: 200, statusText: 'OK', url: URL, error: { error: new SyntaxError('JSON'), text: '<html>' } })),
    };
    TestBed.configureTestingModule({ providers: [provideHttpClient(), { provide: HttpBackend, useValue: backend }] });
    let echec: unknown = null;
    TestBed.inject(HttpHeatmapRepository).heatmap('7j').subscribe({ error: (e: unknown) => (echec = e) });
    expect(echec).toEqual({ type: 'REPONSE_ILLISIBLE' });
  });
});
