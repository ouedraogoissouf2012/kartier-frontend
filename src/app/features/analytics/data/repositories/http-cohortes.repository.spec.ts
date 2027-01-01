import { TestBed } from '@angular/core/testing';
import { HttpBackend, HttpErrorResponse, HttpHeaders, provideHttpClient } from '@angular/common/http';
import { throwError } from 'rxjs';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../../environments/environment';
import { RetentionCohortes } from '../../domain/models/cohortes.model';
import { PlageCohortes } from '../../domain/models/plage-cohortes.model';
import { HttpCohortesRepository } from './http-cohortes.repository';

const URL = `${environment.apiUrl}/admin/analytics/cohorts`;
const AOUT_SEPTEMBRE: PlageCohortes = { depuis: { annee: 2026, numero: 8 }, jusqua: { annee: 2026, numero: 9 } };

/** Réponse minimale et valable du serveur pour une plage d'un mois sans inscrit (vue le 25/12/2026). */
function corps(depuis = '2026-11', jusqua = '2026-11'): Record<string, unknown> {
  const sansInscrit = (jalon: string, observableLe: string, statut: string): Record<string, unknown> =>
    ({ jalon, statut, observableLe, actifs: null, taux: null });
  const retention = [
    sansInscrit('J30', '2026-12-31T00:00:00', 'EN_COURS'),
    sansInscrit('J60', '2027-01-30T00:00:00', 'EN_COURS'),
    sansInscrit('J90', '2027-03-01T00:00:00', 'EN_COURS'),
  ];
  const segment = { inscrits: 0, retention };
  return {
    depuis,
    jusqua,
    calculeLe: '2026-12-25T10:00:00.123456',
    valableJusqua: '2026-12-25T11:00:00.123456',
    regles: {
      fenetreActiviteJours: 30,
      jalons: [
        { jalon: 'J30', debutJours: 0, finJours: 30 },
        { jalon: 'J60', debutJours: 30, finJours: 60 },
        { jalon: 'J90', debutJours: 60, finJours: 90 },
      ],
    },
    cohortes: depuis === jusqua ? [{ mois: depuis, ensemble: segment, clients: segment, prestataires: segment }] : [],
  };
}

/** Corps d'erreur du serveur (`ErrorResponse`, backend #94, ADR 0009). */
function erreur(status: number, code: string, message: string, correlationId = '3f2a1c4e-8b7d-4e21-9a51-0c6b2d7e9f10'): Record<string, unknown> {
  return { status, code, message, timestamp: '2026-12-25T10:00:00.1', correlationId };
}

describe('HttpCohortesRepository', () => {
  let depot: HttpCohortesRepository;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    depot = TestBed.inject(HttpCohortesRepository);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function lire(plage: PlageCohortes | null): { retention: RetentionCohortes | null; echec: unknown } {
    const resultat: { retention: RetentionCohortes | null; echec: unknown } = { retention: null, echec: null };
    depot.cohortes(plage).subscribe({ next: (r) => (resultat.retention = r), error: (e: unknown) => (resultat.echec = e) });
    return resultat;
  }

  describe('lecture', () => {
    it('sans plage : aucun paramètre, le serveur choisit (les 12 mois qui finissent au mois en cours, à SON horloge)', () => {
      const resultat = lire(null);
      const requete = http.expectOne((r) => r.url === URL);
      expect(requete.request.method).toBe('GET');
      expect(requete.request.params.keys()).toEqual([]);
      requete.flush(corps());

      expect(resultat.echec).toBeNull();
      expect(resultat.retention?.plage).toEqual({ depuis: { annee: 2026, numero: 11 }, jusqua: { annee: 2026, numero: 11 } });
      expect(resultat.retention?.cohortes.length).toBe(1);
    });

    it('avec une plage : depuis et jusqua en paramètres de requête, écrits AAAA-MM', () => {
      const resultat = lire({ depuis: { annee: 2026, numero: 11 }, jusqua: { annee: 2026, numero: 11 } });
      const requete = http.expectOne((r) => r.url === URL);
      expect(requete.request.params.get('depuis')).toBe('2026-11');
      expect(requete.request.params.get('jusqua')).toBe('2026-11');
      expect(requete.request.params.keys().length).toBe(2);
      requete.flush(corps());
      expect(resultat.retention).not.toBeNull();
    });

    it('une réponse pour une autre plage que celle demandée est illisible (jamais affichée sous le mauvais titre)', () => {
      const resultat = lire(AOUT_SEPTEMBRE);
      const requete = http.expectOne((r) => r.url === URL);
      // Deux mois distincts : chaque borne part dans son propre paramètre (un mois seul ne le prouverait pas).
      expect([requete.request.params.get('depuis'), requete.request.params.get('jusqua')]).toEqual(['2026-08', '2026-09']);
      requete.flush(corps());
      expect(resultat.retention).toBeNull();
      expect(resultat.echec).toEqual({ type: 'REPONSE_ILLISIBLE' });
    });

    it('une réponse hors contrat est illisible, rien n’est affiché à moitié', () => {
      const resultat = lire(null);
      http.expectOne((r) => r.url === URL).flush({ ...corps(), cohortes: null });
      expect(resultat.retention).toBeNull();
      expect(resultat.echec).toEqual({ type: 'REPONSE_ILLISIBLE' });
    });

    it('un corps illisible avec un statut de succès (JSON invalide, page d’un intermédiaire) est illisible', () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          provideHttpClient(),
          { provide: HttpBackend, useValue: { handle: () => throwError(() => new HttpErrorResponse({ status: 200, error: 'pas du JSON' })) } },
        ],
      });
      let echec: unknown = null;
      TestBed.inject(HttpCohortesRepository).cohortes(null).subscribe({ error: (e: unknown) => (echec = e) });
      expect(echec).toEqual({ type: 'REPONSE_ILLISIBLE' });
      http = { verify: () => undefined } as unknown as HttpTestingController;
    });
  });

  describe('refus et pannes traduits en échecs du domaine', () => {
    function echecDe(statut: number, corpsErreur: Record<string, unknown> | string | null, entetes?: HttpHeaders): unknown {
      const resultat = lire(AOUT_SEPTEMBRE);
      http.expectOne((r) => r.url === URL).flush(corpsErreur, { status: statut, statusText: 'x', headers: entetes });
      expect(resultat.retention).toBeNull();
      return resultat.echec;
    }

    it('400 PLAGE_COHORTES_INVALIDE : plage refusée, avec le message du serveur (qui ne renvoie jamais la valeur reçue)', () => {
      expect(echecDe(400, erreur(400, 'PLAGE_COHORTES_INVALIDE', '« jusqua » ne peut pas dépasser le mois en cours'))).toEqual({
        type: 'PLAGE_REFUSEE',
        motif: '« jusqua » ne peut pas dépasser le mois en cours',
      });
    });

    it('400 PLAGE_COHORTES_INVALIDE sans message : plage refusée, sans motif', () => {
      expect(echecDe(400, erreur(400, 'PLAGE_COHORTES_INVALIDE', '  '))).toEqual({ type: 'PLAGE_REFUSEE', motif: null });
    });

    it('un autre refus 4xx (autre code, ou aucun corps) : refus générique, avec le message s’il y en a un', () => {
      expect(echecDe(400, erreur(400, 'PARAMETRE_INVALIDE', 'Paramètre invalide'))).toEqual({ type: 'REFUSEE', motif: 'Paramètre invalide' });
      expect(echecDe(404, erreur(404, 'ROUTE_INCONNUE', 'Adresse inconnue'))).toEqual({ type: 'REFUSEE', motif: 'Adresse inconnue' });
      expect(echecDe(400, null)).toEqual({ type: 'REFUSEE', motif: null });
    });

    it('403 : accès refusé, avec le motif du serveur (administrateur désactivé en base)', () => {
      expect(echecDe(403, erreur(403, 'ACCES_REFUSE', 'Réservé aux administrateurs'))).toEqual({
        type: 'ACCES_REFUSE',
        motif: 'Réservé aux administrateurs',
      });
      expect(echecDe(403, erreur(403, 'COMPTE_DESACTIVE', 'Compte désactivé'))).toEqual({ type: 'ACCES_REFUSE', motif: 'Compte désactivé' });
    });

    it('403 sans corps (sans jeton) et 401 : accès refusé sans motif', () => {
      expect(echecDe(403, null)).toEqual({ type: 'ACCES_REFUSE', motif: null });
      expect(echecDe(401, '')).toEqual({ type: 'ACCES_REFUSE', motif: null });
    });

    it('5xx : indisponible ; le message n’est jamais repris, seule la référence pour le support', () => {
      const echec = echecDe(500, erreur(500, 'ERREUR_INTERNE', 'NullPointerException at com.kartier…'));
      expect(echec).toEqual({ type: 'INDISPONIBLE', reference: '3f2a1c4e-8b7d-4e21-9a51-0c6b2d7e9f10' });
      expect(JSON.stringify(echec)).not.toContain('NullPointer');
    });

    it('5xx sans corps JSON : la référence de l’en-tête X-Correlation-Id, sinon aucune', () => {
      expect(echecDe(503, '<html>Bad gateway</html>', new HttpHeaders({ 'X-Correlation-Id': 'abc-123' }))).toEqual({
        type: 'INDISPONIBLE',
        reference: 'abc-123',
      });
      expect(echecDe(502, null)).toEqual({ type: 'INDISPONIBLE', reference: null });
    });

    it('une référence qui n’en a pas la forme n’est jamais montrée (texte libre, balisage, trop longue)', () => {
      expect(echecDe(500, erreur(500, 'ERREUR_INTERNE', 'x', '<script>alert(1)</script>'))).toEqual({ type: 'INDISPONIBLE', reference: null });
      expect(echecDe(500, erreur(500, 'ERREUR_INTERNE', 'x', 'a'.repeat(65)))).toEqual({ type: 'INDISPONIBLE', reference: null });
      expect(echecDe(500, { ...erreur(500, 'ERREUR_INTERNE', 'x'), correlationId: 42 })).toEqual({ type: 'INDISPONIBLE', reference: null });
    });

    it('statut 0 : hors ligne', () => {
      const resultat = lire(null);
      http.expectOne((r) => r.url === URL).error(new ProgressEvent('error'), { status: 0 });
      expect(resultat.echec).toEqual({ type: 'HORS_LIGNE' });
    });
  });
});
