import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../../environments/environment';
import {
  DEMANDES_CLIENT_REPOSITORY,
  DEVIS_REPOSITORY,
  FICHES_PRESTATAIRES_REPOSITORY,
  PROFIL_CLIENT_REPOSITORY,
  RECHERCHE_SERVICES_REPOSITORY,
  SEQUESTRE_REPOSITORY,
} from '../../domain/repositories/client.repositories';
import { provideDepotsClient } from '../provide-depots-client';
import { REVUES_DEMANDES_REPOSITORY } from '../../../revue/domain/repositories/revue.repositories';
import { HttpRevuesDemandesRepository } from '../../../revue/data/repositories/http-revues-demandes.repository';
import { HttpDemandesClientRepository } from './http-demandes-client.repository';
import { HttpDevisRepository } from './http-devis.repository';
import { HttpFichesPrestatairesRepository } from './http-fiches-prestataires.repository';
import { HttpProfilClientRepository } from './http-profil-client.repository';
import { HttpRechercheServicesRepository } from './http-recherche-services.repository';
import { HttpSequestreRepository } from './http-sequestre.repository';

const API = environment.apiUrl;

/** Réponse réelle de `GET /services/search` (`ServiceTrouveResponse`, backend main). */
const SERVICE_API = {
  id: 's1', prestataireId: 'p1', prestataireNom: 'Awa Koné', prestatairePhotoUrl: 'https://exemple.ci/awa.jpg',
  prestataireLatitude: 5.36, prestataireLongitude: -3.98, categorie: 'PLOMBERIE', titre: 'Réparation de fuites',
  description: 'À domicile', tarif: 5000, disponible: true, distanceKm: 1.4, prestataireVerifie: true, scoreMatching: 68.9,
  detailMatching: {
    rayonKm: 5, trustScore: 78, demandesEnCours: 1, collaborations: 2,
    metriques: [
      { code: 'DISTANCE', poids: 35, valeur: 72, statut: 'MESUREE' },
      { code: 'TRUST_SCORE', poids: 25, valeur: 78, statut: 'MESUREE' },
      { code: 'DISPONIBILITE', poids: 20, valeur: 50, statut: 'MESUREE' },
      { code: 'HISTORIQUE', poids: 20, valeur: 66.7, statut: 'MESUREE' },
    ],
  },
};

const DEMANDE_API = {
  id: 'd1', clientId: 'c1', clientNom: 'Koffi A.', prestataireId: 'p1', prestataireNom: 'Awa Koné',
  categorie: 'PLOMBERIE', titre: 'Fuite', description: 'Sous l’évier', adresse: 'Angré', latitude: null, longitude: null,
  statut: 'OUVERTE', createdAt: '2026-12-20T10:30:00', updatedAt: '2026-12-20T10:30:00',
};

const DEVIS_API = {
  id: 'v1', demandeId: 'd1', prestataireId: 'p1', montantXof: 25000, description: 'Siphon et joints',
  statut: 'PROPOSE', proposeLe: '2026-12-20T12:00:00', expireLe: '2027-01-19T12:00:00', clotureLe: null,
};

const SEQUESTRE_API = {
  id: 'q1', demandeId: 'd1', devisId: 'v1', montantXof: 25000, statut: 'HELD', creeLe: '2026-12-20T13:00:00',
  encaisseLe: '2026-12-20T14:00:00', motifCloture: null, closLe: null, partPrestataireXof: null, partClientXof: null,
  reglement: null, reglementTransmisLe: null, etatLitige: 'LIBRE', liberationAutomatiqueLe: null,
};

const PROFIL_API = {
  id: 'c1', nom: 'Koffi Aka', email: 'koffi@exemple.ci', telephone: '+225 07 00 00 01', photoUrl: null, quartierNom: 'Cocody',
  noteMoyenne: 4.5, nbEvaluations: 1, services: [],
  evaluations: [{ id: 'e1', evaluateurNom: 'Awa Koné', note: 5, commentaire: '  ', createdAt: '2026-12-16T09:00:00' }],
};

/**
 * Réponse réelle de `GET /users/{id}/profile` (`PrestataireProfileResponse`, backend main) pour un prestataire : elle
 * contient son e-mail et son téléphone (backend #81), qu'une fiche publique ne doit jamais reprendre.
 */
const FICHE_API = {
  id: 'p1', nom: 'Awa Koné', email: 'awa.kone@exemple.ci', telephone: '+225 01 02 03 04 05',
  photoUrl: 'https://exemple.ci/awa.jpg', quartierNom: 'Cocody, Abidjan', noteMoyenne: 4.3, nbEvaluations: 3,
  services: [
    { id: 's1', categorie: 'PLOMBERIE', titre: 'Réparation de fuites', description: 'À domicile', tarif: 5000, disponible: true },
    { id: 's2', categorie: 'ELECTRICITE', titre: 'Dépannage', description: null, tarif: null, disponible: false },
  ],
  evaluations: [{ id: 'e1', evaluateurNom: 'Koffi A.', note: 4, commentaire: 'Travail soigné', createdAt: '2026-12-16T09:00:00' }],
};

/** Réponse réelle de `GET /prestataires/{id}/trust-score` (`TrustScoreResponse`, backend main). */
const TRUST_SCORE_API = {
  prestataireId: 'p1', statut: 'CALCULE', score: 81, couverture: 70,
  metriques: [
    { code: 'NOTE', poids: 30, statut: 'DISPONIBLE', valeur: 75, observations: 3 },
    { code: 'COMPLETION', poids: 25, statut: 'DISPONIBLE', valeur: 100, observations: 3 },
    { code: 'TEMPS_REPONSE', poids: 15, statut: 'INDISPONIBLE', valeur: null, observations: null },
    { code: 'VERIFICATION', poids: 15, statut: 'DISPONIBLE', valeur: 100, observations: 1 },
    { code: 'LITIGES', poids: 15, statut: 'INSUFFISANT', valeur: null, observations: 0 },
  ],
};

describe('Dépôts HTTP de la feature client', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideDepotsClient()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lie chaque port à son implémentation HTTP', () => {
    expect(TestBed.inject(RECHERCHE_SERVICES_REPOSITORY)).toBeInstanceOf(HttpRechercheServicesRepository);
    expect(TestBed.inject(DEMANDES_CLIENT_REPOSITORY)).toBeInstanceOf(HttpDemandesClientRepository);
    expect(TestBed.inject(DEVIS_REPOSITORY)).toBeInstanceOf(HttpDevisRepository);
    expect(TestBed.inject(SEQUESTRE_REPOSITORY)).toBeInstanceOf(HttpSequestreRepository);
    expect(TestBed.inject(PROFIL_CLIENT_REPOSITORY)).toBeInstanceOf(HttpProfilClientRepository);
    expect(TestBed.inject(FICHES_PRESTATAIRES_REPOSITORY)).toBeInstanceOf(HttpFichesPrestatairesRepository);
    // #8 : le client évalue ses demandes terminées (revue en double aveugle).
    expect(TestBed.inject(REVUES_DEMANDES_REPOSITORY)).toBeInstanceOf(HttpRevuesDemandesRepository);
  });

  describe('recherche', () => {
    it('envoie la position, le rayon et la catégorie, et traduit les résultats dans l’ordre du serveur', () => {
      let resultats: unknown;
      TestBed.inject(RECHERCHE_SERVICES_REPOSITORY)
        .rechercher({ position: { latitude: 5.36, longitude: -3.98 }, rayonKm: 10, categorie: 'PLOMBERIE' })
        .subscribe((r) => (resultats = r));
      const req = http.expectOne((r) => r.url === `${API}/services/search`);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.keys().sort()).toEqual(['categorie', 'lat', 'lon', 'rayon']);
      expect(req.request.params.get('lat')).toBe('5.36');
      expect(req.request.params.get('lon')).toBe('-3.98');
      expect(req.request.params.get('rayon')).toBe('10');
      expect(req.request.params.get('categorie')).toBe('PLOMBERIE');
      req.flush([SERVICE_API, { ...SERVICE_API, id: 's2' }]);
      expect(resultats).toEqual([
        {
          id: 's1', prestataireId: 'p1', prestataireNom: 'Awa Koné', prestatairePhotoUrl: 'https://exemple.ci/awa.jpg',
          categorie: 'PLOMBERIE', titre: 'Réparation de fuites', description: 'À domicile', tarif: 5000, distanceKm: 1.4,
          prestataireVerifie: true, scoreMatching: 68.9,
          detail: {
            rayonKm: 5, trustScore: 78, demandesEnCours: 1, collaborations: 2,
            metriques: SERVICE_API.detailMatching.metriques,
          },
        },
        jasmine.objectContaining({ id: 's2' }),
      ]);
    });

    it('n’envoie pas de catégorie pour « toutes catégories »', () => {
      TestBed.inject(RECHERCHE_SERVICES_REPOSITORY)
        .rechercher({ position: { latitude: 5.32, longitude: -4.0267 }, rayonKm: 5, categorie: null })
        .subscribe();
      const req = http.expectOne((r) => r.url === `${API}/services/search`);
      expect(req.request.params.has('categorie')).toBeFalse();
      req.flush([]);
    });

    it('traite une photo, une description, un tarif, une distance ou un Trust Score absents comme absents', () => {
      let resultats: unknown[] = [];
      TestBed.inject(RECHERCHE_SERVICES_REPOSITORY)
        .rechercher({ position: { latitude: 5.36, longitude: -3.98 }, rayonKm: 5, categorie: null })
        .subscribe((r) => (resultats = [...r]));
      const { prestatairePhotoUrl: _p, description: _d, tarif: _t, distanceKm: _k, ...sansFacultatifs } = SERVICE_API;
      http.expectOne((r) => r.url === `${API}/services/search`).flush([
        { ...SERVICE_API, prestatairePhotoUrl: '', description: '   ', tarif: null, distanceKm: null,
          detailMatching: { ...SERVICE_API.detailMatching, trustScore: null, metriques: null } },
        { ...sansFacultatifs, detailMatching: { rayonKm: 5, demandesEnCours: 0, collaborations: 0 } },
      ]);
      for (const r of resultats) {
        expect(r).toEqual(jasmine.objectContaining({ prestatairePhotoUrl: null, description: null, tarif: null, distanceKm: null }));
        expect((r as { detail: { trustScore: unknown; metriques: unknown } }).detail).toEqual(
          jasmine.objectContaining({ trustScore: null, metriques: [] }),
        );
      }
    });
  });

  describe('demandes', () => {
    it('lit les demandes du client connecté', () => {
      let demandes: unknown;
      TestBed.inject(DEMANDES_CLIENT_REPOSITORY).mesDemandes().subscribe((d) => (demandes = d));
      const req = http.expectOne(`${API}/demandes/mes-demandes`);
      expect(req.request.method).toBe('GET');
      req.flush([DEMANDE_API]);
      expect(demandes).toEqual([{
        id: 'd1', prestataireId: 'p1', prestataireNom: 'Awa Koné', categorie: 'PLOMBERIE', titre: 'Fuite',
        description: 'Sous l’évier', adresse: 'Angré', statut: 'OUVERTE', createdAt: '2026-12-20T10:30:00',
        updatedAt: '2026-12-20T10:30:00',
      }]);
    });

    it('traite un prestataire, une description, une adresse ou une date de modification absents comme absents', () => {
      let demandes: unknown[] = [];
      TestBed.inject(DEMANDES_CLIENT_REPOSITORY).mesDemandes().subscribe((d) => (demandes = [...d]));
      http.expectOne(`${API}/demandes/mes-demandes`).flush([
        { ...DEMANDE_API, prestataireId: null, prestataireNom: null, description: '', adresse: '  ', updatedAt: null },
      ]);
      expect(demandes[0]).toEqual(jasmine.objectContaining({
        prestataireId: null, prestataireNom: null, description: null, adresse: null, updatedAt: null,
      }));
    });

    it('traite les horodatages vides des réponses de création et de changement de statut comme absents (constat backend)', () => {
      let annulee: unknown;
      TestBed.inject(DEMANDES_CLIENT_REPOSITORY).annuler('d1').subscribe((d) => (annulee = d));
      http.expectOne(`${API}/demandes/d1/statut`).flush({ ...DEMANDE_API, statut: 'ANNULEE', createdAt: null, updatedAt: null });
      expect(annulee).toEqual(jasmine.objectContaining({ statut: 'ANNULEE', createdAt: null, updatedAt: null }));
    });

    it('crée une demande avec les seuls champs de CreateDemandeRequest (pas de client ni de position)', () => {
      let creee: unknown;
      TestBed.inject(DEMANDES_CLIENT_REPOSITORY)
        .creer({ prestataireId: 'p1', categorie: 'PLOMBERIE', titre: 'Fuite', description: null, adresse: 'Angré' })
        .subscribe((d) => (creee = d));
      const req = http.expectOne(`${API}/demandes`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ prestataireId: 'p1', categorie: 'PLOMBERIE', titre: 'Fuite', description: null, adresse: 'Angré' });
      req.flush(DEMANDE_API);
      expect(creee).toEqual(jasmine.objectContaining({ id: 'd1', statut: 'OUVERTE' }));
    });

    it('annule une demande par la transition ANNULEE et renvoie la demande enregistrée', () => {
      let annulee: unknown;
      TestBed.inject(DEMANDES_CLIENT_REPOSITORY).annuler('d/1').subscribe((d) => (annulee = d));
      const req = http.expectOne(`${API}/demandes/d%2F1/statut`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({ statut: 'ANNULEE' });
      req.flush({ ...DEMANDE_API, statut: 'ANNULEE' });
      expect(annulee).toEqual(jasmine.objectContaining({ statut: 'ANNULEE' }));
    });
  });

  describe('devis', () => {
    it('lit l’historique des devis d’une demande', () => {
      let devis: unknown;
      TestBed.inject(DEVIS_REPOSITORY).devisDe('d1').subscribe((d) => (devis = d));
      const req = http.expectOne(`${API}/demandes/d1/devis`);
      expect(req.request.method).toBe('GET');
      req.flush([DEVIS_API]);
      expect(devis).toEqual([{
        id: 'v1', demandeId: 'd1', prestataireId: 'p1', montantXof: 25000, description: 'Siphon et joints',
        statut: 'PROPOSE', proposeLe: '2026-12-20T12:00:00', expireLe: '2027-01-19T12:00:00', clotureLe: null,
      }]);
    });

    it('accepte et refuse un devis sans corps (l’acteur est celui du jeton)', () => {
      const depot = TestBed.inject(DEVIS_REPOSITORY);
      let accepte: unknown;
      let refuse: unknown;
      depot.accepter('v1').subscribe((d) => (accepte = d));
      const reqA = http.expectOne(`${API}/devis/v1/accepter`);
      expect(reqA.request.method).toBe('PUT');
      expect(reqA.request.body).toBeNull();
      reqA.flush({ ...DEVIS_API, statut: 'ACCEPTE', clotureLe: '2026-12-21T09:00:00' });
      expect(accepte).toEqual(jasmine.objectContaining({ statut: 'ACCEPTE', clotureLe: '2026-12-21T09:00:00' }));

      depot.refuser('v2').subscribe((d) => (refuse = d));
      const reqR = http.expectOne(`${API}/devis/v2/refuser`);
      expect(reqR.request.method).toBe('PUT');
      expect(reqR.request.body).toBeNull();
      reqR.flush({ ...DEVIS_API, id: 'v2', statut: 'REFUSE' });
      expect(refuse).toEqual(jasmine.objectContaining({ id: 'v2', statut: 'REFUSE' }));
    });
  });

  describe('séquestre', () => {
    it('lit le séquestre d’une demande', () => {
      let sequestre: unknown;
      TestBed.inject(SEQUESTRE_REPOSITORY).sequestreDe('d1').subscribe((s) => (sequestre = s));
      const req = http.expectOne(`${API}/demandes/d1/sequestre`);
      expect(req.request.method).toBe('GET');
      req.flush(SEQUESTRE_API);
      expect(sequestre).toEqual({
        id: 'q1', demandeId: 'd1', devisId: 'v1', montantXof: 25000, statut: 'HELD', creeLe: '2026-12-20T13:00:00',
        encaisseLe: '2026-12-20T14:00:00', motifCloture: null, closLe: null, partPrestataireXof: null, partClientXof: null,
        reglement: null, reglementTransmisLe: null, etatLitige: 'LIBRE', liberationAutomatiqueLe: null,
      });
    });

    it('un 404 (aucun devis accepté) signifie l’absence de séquestre, pas un échec', () => {
      let sequestre: unknown = 'non reçu';
      let erreur: unknown;
      TestBed.inject(SEQUESTRE_REPOSITORY).sequestreDe('d1').subscribe({ next: (s) => (sequestre = s), error: (e) => (erreur = e) });
      http.expectOne(`${API}/demandes/d1/sequestre`).flush({ status: 404, message: 'Aucun séquestre' }, { status: 404, statusText: 'Not Found' });
      expect(sequestre).toBeNull();
      expect(erreur).toBeUndefined();
    });

    it('les autres refus restent des erreurs', () => {
      let erreur: unknown;
      TestBed.inject(SEQUESTRE_REPOSITORY).sequestreDe('d1').subscribe({ error: (e) => (erreur = e) });
      http.expectOne(`${API}/demandes/d1/sequestre`).flush({ status: 403, message: 'Accès refusé' }, { status: 403, statusText: 'Forbidden' });
      expect(erreur).toEqual(jasmine.any(HttpErrorResponse));
      expect((erreur as HttpErrorResponse).status).toBe(403);
    });

    it('libère les fonds sans corps et renvoie le séquestre enregistré', () => {
      let libere: unknown;
      TestBed.inject(SEQUESTRE_REPOSITORY).liberer('d1').subscribe((s) => (libere = s));
      const req = http.expectOne(`${API}/demandes/d1/sequestre/liberer`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toBeNull();
      req.flush({ ...SEQUESTRE_API, statut: 'RELEASED', motifCloture: 'CONFIRMATION_CLIENT', partPrestataireXof: 25000, partClientXof: 0, reglement: 'A_TRANSMETTRE' });
      expect(libere).toEqual(jasmine.objectContaining({ statut: 'RELEASED', partPrestataireXof: 25000, partClientXof: 0, reglement: 'A_TRANSMETTRE' }));
    });
  });

  describe('profil', () => {
    it('lit le profil du compte connecté sur /users/me et ne garde que les avis révélés reçus', () => {
      let profil: unknown;
      TestBed.inject(PROFIL_CLIENT_REPOSITORY).monProfil().subscribe((p) => (profil = p));
      const req = http.expectOne(`${API}/users/me`);
      expect(req.request.method).toBe('GET');
      req.flush(PROFIL_API);
      expect(profil).toEqual({
        id: 'c1', nom: 'Koffi Aka', email: 'koffi@exemple.ci', telephone: '+225 07 00 00 01', photoUrl: null,
        quartierNom: 'Cocody', noteMoyenne: 4.5, nbEvaluations: 1,
        avis: [{ id: 'e1', evaluateurNom: 'Awa Koné', note: 5, commentaire: null, createdAt: '2026-12-16T09:00:00' }],
      });
    });

    it('traite des avis absents, une note absente ou un téléphone vide comme absents', () => {
      let profil: unknown;
      TestBed.inject(PROFIL_CLIENT_REPOSITORY).monProfil().subscribe((p) => (profil = p));
      http.expectOne(`${API}/users/me`).flush({ ...PROFIL_API, telephone: '', noteMoyenne: null, nbEvaluations: 0, evaluations: null });
      expect(profil).toEqual(jasmine.objectContaining({ telephone: null, noteMoyenne: null, nbEvaluations: 0, avis: [] }));
    });

    it('n’envoie que le nom et le téléphone : photo et quartier sont conservés par le backend', () => {
      let profil: unknown;
      TestBed.inject(PROFIL_CLIENT_REPOSITORY).mettreAJour({ nom: 'Koffi Aka', telephone: '' }).subscribe((p) => (profil = p));
      const req = http.expectOne(`${API}/users/me`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({ nom: 'Koffi Aka', telephone: '' });
      req.flush({ ...PROFIL_API, telephone: null });
      expect(profil).toEqual(jasmine.objectContaining({ nom: 'Koffi Aka', telephone: null }));
    });
  });

  describe('fiche d’un prestataire', () => {
    it('lit le profil public sur /users/{id}/profile, identifiant encodé', () => {
      let fiche: unknown;
      TestBed.inject(FICHES_PRESTATAIRES_REPOSITORY).fiche('p 1').subscribe((f) => (fiche = f));
      const req = http.expectOne(`${API}/users/p%201/profile`);
      expect(req.request.method).toBe('GET');
      req.flush(FICHE_API);
      expect(fiche).toEqual({
        id: 'p1', nom: 'Awa Koné', photoUrl: 'https://exemple.ci/awa.jpg', quartierNom: 'Cocody, Abidjan',
        noteMoyenne: 4.3, nbEvaluations: 3,
        services: [
          { id: 's1', categorie: 'PLOMBERIE', titre: 'Réparation de fuites', description: 'À domicile', tarif: 5000, disponible: true },
          { id: 's2', categorie: 'ELECTRICITE', titre: 'Dépannage', description: null, tarif: null, disponible: false },
        ],
        avis: [{ id: 'e1', evaluateurNom: 'Koffi A.', note: 4, commentaire: 'Travail soigné', createdAt: '2026-12-16T09:00:00' }],
      });
    });

    it('ne garde ni l’e-mail ni le téléphone que le serveur renvoie (backend #81) : aucune coordonnée dans la fiche', () => {
      let fiche: object | undefined;
      TestBed.inject(FICHES_PRESTATAIRES_REPOSITORY).fiche('p1').subscribe((f) => (fiche = f));
      http.expectOne(`${API}/users/p1/profile`).flush(FICHE_API);
      expect(Object.keys(fiche!)).not.toContain('email');
      expect(Object.keys(fiche!)).not.toContain('telephone');
      const serialisee = JSON.stringify(fiche);
      expect(serialisee).not.toContain(FICHE_API.email);
      expect(serialisee).not.toContain(FICHE_API.telephone);
    });

    it('traite une photo, un quartier, une note, des services ou des avis absents comme absents', () => {
      let fiche: unknown;
      TestBed.inject(FICHES_PRESTATAIRES_REPOSITORY).fiche('p1').subscribe((f) => (fiche = f));
      http.expectOne(`${API}/users/p1/profile`).flush({
        ...FICHE_API, photoUrl: ' ', quartierNom: null, noteMoyenne: null, nbEvaluations: 0, services: null, evaluations: null,
      });
      expect(fiche).toEqual(jasmine.objectContaining({
        photoUrl: null, quartierNom: null, noteMoyenne: null, nbEvaluations: 0, services: [], avis: [],
      }));
    });

    it('lit le Trust Score complet du prestataire sur /prestataires/{id}/trust-score', () => {
      let trustScore: unknown;
      TestBed.inject(FICHES_PRESTATAIRES_REPOSITORY).trustScore('p 1').subscribe((t) => (trustScore = t));
      const req = http.expectOne(`${API}/prestataires/p%201/trust-score`);
      expect(req.request.method).toBe('GET');
      req.flush(TRUST_SCORE_API);
      expect(trustScore).toEqual(jasmine.objectContaining({ prestataireId: 'p1', statut: 'CALCULE', score: 81, couverture: 70 }));
      expect((trustScore as { metriques: unknown[] }).metriques.length).toBe(5);
    });

    it('laisse passer un refus du serveur (404 : pas un prestataire) pour que la page le dise', () => {
      let erreur: HttpErrorResponse | undefined;
      TestBed.inject(FICHES_PRESTATAIRES_REPOSITORY).trustScore('c1').subscribe({ error: (e: HttpErrorResponse) => (erreur = e) });
      http.expectOne(`${API}/prestataires/c1/trust-score`)
        .flush({ status: 404, message: 'Prestataire introuvable' }, { status: 404, statusText: 'Not Found' });
      expect(erreur?.status).toBe(404);
    });
  });
});
