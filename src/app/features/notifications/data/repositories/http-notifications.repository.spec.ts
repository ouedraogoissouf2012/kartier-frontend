import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { EchecNotifications, NatureEchecNotifications } from '../../domain/models/echec-notifications.model';
import { HttpNotificationsRepository } from './http-notifications.repository';

const API = environment.apiUrl;

describe('HttpNotificationsRepository', () => {
  let depot: HttpNotificationsRepository;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    depot = TestBed.inject(HttpNotificationsRepository);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  /** Erreur reçue par l'abonné d'un appel ; lue APRÈS la réponse du serveur simulé (`recue()`). */
  function ecouterErreur(appel: Observable<unknown>): () => unknown {
    let recue: unknown = 'aucune';
    appel.subscribe({ next: () => fail('aucune valeur attendue'), error: (e: unknown) => (recue = e) });
    return () => recue;
  }

  describe('boite()', () => {
    it('lit GET /notifications et traduit le contrat', () => {
      let boite: unknown;
      depot.boite().subscribe((b) => (boite = b));
      const requete = http.expectOne(`${API}/notifications`);
      expect(requete.request.method).toBe('GET');
      requete.flush([{ id: 'n1', titre: 'Devis accepté', message: 'Votre devis est accepté.', lue: false, createdAt: '2026-12-26T09:30:00' }]);
      expect(boite).toEqual([
        { id: 'n1', titre: 'Devis accepté', message: 'Votre devis est accepté.', lue: false, recueLe: new Date(2026, 11, 26, 9, 30) },
      ]);
    });

    it('émet un échec INCONNUE pour une réponse qui ne respecte pas le contrat (jamais une boîte vide)', () => {
      const erreur = ecouterErreur(depot.boite());
      http.expectOne(`${API}/notifications`).flush([{ id: 'n1', titre: 'T', message: 'M', createdAt: '2026-12-26T09:30:00' }]);
      expect(erreur()).toEqual(jasmine.any(EchecNotifications));
      expect((erreur() as EchecNotifications).nature).toBe('INCONNUE');
    });
  });

  describe('nombreNonLues()', () => {
    it('lit GET /notifications/count', () => {
      let nombre: number | undefined;
      depot.nombreNonLues().subscribe((n) => (nombre = n));
      const requete = http.expectOne(`${API}/notifications/count`);
      expect(requete.request.method).toBe('GET');
      requete.flush({ nonLues: 4 });
      expect(nombre).toBe(4);
    });

    it('émet un échec INCONNUE pour un compteur illisible', () => {
      const erreur = ecouterErreur(depot.nombreNonLues());
      http.expectOne(`${API}/notifications/count`).flush({ nonLues: -2 });
      expect(erreur()).toEqual(jasmine.any(EchecNotifications));
      expect((erreur() as EchecNotifications).nature).toBe('INCONNUE');
    });
  });

  describe('marquerToutesLues()', () => {
    it('envoie PUT /notifications/lire-toutes sans corps, et se termine sur le 204 du serveur', () => {
      let termine = false;
      let valeurs = 0;
      depot.marquerToutesLues().subscribe({ next: () => valeurs++, complete: () => (termine = true) });
      const requete = http.expectOne(`${API}/notifications/lire-toutes`);
      expect(requete.request.method).toBe('PUT');
      expect(requete.request.body).toBeNull();
      requete.flush(null, { status: 204, statusText: 'No Content' });
      expect(valeurs).toBe(1);
      expect(termine).toBeTrue();
    });
  });

  it('n’appelle jamais un marquage individuel (PUT /notifications/{id}/lire n’existe pas, backend #76)', () => {
    depot.boite().subscribe();
    depot.nombreNonLues().subscribe();
    depot.marquerToutesLues().subscribe();
    const requetes = http.match(() => true);
    expect(requetes.map((r) => `${r.request.method} ${r.request.url}`)).toEqual([
      `GET ${API}/notifications`,
      `GET ${API}/notifications/count`,
      `PUT ${API}/notifications/lire-toutes`,
    ]);
    requetes[0].flush([]);
    requetes[1].flush({ nonLues: 0 });
    requetes[2].flush(null, { status: 204, statusText: 'No Content' });
  });

  describe('traduction des erreurs de transport', () => {
    const cas: readonly [string, number, NatureEchecNotifications][] = [
      ['statut 0 (réseau coupé, serveur arrêté)', 0, 'HORS_LIGNE'],
      ['404 (service absent de ce serveur)', 404, 'INTROUVABLE'],
      ['401 (session refusée)', 401, 'INCONNUE'],
      ['403', 403, 'INCONNUE'],
      ['500', 500, 'INCONNUE'],
      ['503', 503, 'INCONNUE'],
    ];
    const appels: readonly [string, (d: HttpNotificationsRepository) => Observable<unknown>, string][] = [
      ['boite', (d) => d.boite(), `${API}/notifications`],
      ['nombreNonLues', (d) => d.nombreNonLues(), `${API}/notifications/count`],
      ['marquerToutesLues', (d) => d.marquerToutesLues(), `${API}/notifications/lire-toutes`],
    ];
    for (const [nomAppel, appeler, url] of appels) {
      for (const [libelle, statut, nature] of cas) {
        it(`${nomAppel} : ${libelle} → ${nature}`, () => {
          const erreur = ecouterErreur(appeler(depot));
          const requete = http.expectOne(url);
          if (statut === 0) {
            requete.error(new ProgressEvent('error'), { status: 0, statusText: 'Unknown Error' });
          } else {
            requete.flush({ status: statut, message: 'Détail interne', timestamp: '2026-12-26T09:30:00' }, { status: statut, statusText: 'Erreur' });
          }
          expect(erreur()).toEqual(jasmine.any(EchecNotifications));
          expect((erreur() as EchecNotifications).nature).toBe(nature);
        });
      }
    }
  });
});
