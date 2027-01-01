import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../../environments/environment';
import { ProfilPrestataire } from '../../domain/models/profil-prestataire.model';
import {
  CONFIANCE_PRESTATAIRE_REPOSITORY,
  DEMANDES_RECUES_REPOSITORY,
  PROFIL_PRESTATAIRE_REPOSITORY,
  SERVICES_PRESTATAIRE_REPOSITORY,
} from '../../domain/repositories/prestataire.repositories';
import { provideDepotsPrestataire } from '../provide-depots-prestataire';
import { REVUES_DEMANDES_REPOSITORY } from '../../../revue/domain/repositories/revue.repositories';
import { HttpRevuesDemandesRepository } from '../../../revue/data/repositories/http-revues-demandes.repository';
import { HttpConfiancePrestataireRepository } from './http-confiance-prestataire.repository';
import { HttpDemandesRecuesRepository } from './http-demandes-recues.repository';
import { HttpProfilPrestataireRepository } from './http-profil-prestataire.repository';
import { HttpServicesPrestataireRepository } from './http-services-prestataire.repository';

const API = environment.apiUrl;

/** Réponse réelle de `GET /users/me` (`PrestataireProfileResponse`, backend main). */
const PROFIL_API = {
  id: 'u1',
  nom: 'Awa Koné',
  email: 'awa@exemple.ci',
  telephone: '+225 01 02 03 04',
  photoUrl: 'https://exemple.ci/awa.jpg',
  quartierNom: 'Cocody',
  noteMoyenne: 4.6,
  nbEvaluations: 12,
  services: [
    { id: 's1', categorie: 'PLOMBERIE', titre: 'Fuites', description: 'À domicile', tarif: 5000, disponible: true },
    { id: 's2', categorie: 'ELECTRICITE', titre: 'Prises', description: null, tarif: null, disponible: false },
  ],
  evaluations: [{ id: 'e1', evaluateurNom: 'Koffi', note: 5, commentaire: null, createdAt: '2026-12-01T09:00:00' }],
};

const DEMANDE_API = {
  id: 'd1', clientId: 'c1', clientNom: 'Koffi A.', prestataireId: 'u1', prestataireNom: 'Awa Koné',
  categorie: 'PLOMBERIE', titre: 'Fuite', description: 'Sous l’évier', adresse: 'Angré', latitude: 5.39, longitude: -3.98,
  statut: 'OUVERTE', createdAt: '2026-12-20T10:30:00', updatedAt: '2026-12-20T10:30:00',
};

describe('Dépôts HTTP de la feature prestataire', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideDepotsPrestataire()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lie chaque port à son implémentation HTTP', () => {
    expect(TestBed.inject(PROFIL_PRESTATAIRE_REPOSITORY)).toBeInstanceOf(HttpProfilPrestataireRepository);
    expect(TestBed.inject(CONFIANCE_PRESTATAIRE_REPOSITORY)).toBeInstanceOf(HttpConfiancePrestataireRepository);
    expect(TestBed.inject(SERVICES_PRESTATAIRE_REPOSITORY)).toBeInstanceOf(HttpServicesPrestataireRepository);
    expect(TestBed.inject(DEMANDES_RECUES_REPOSITORY)).toBeInstanceOf(HttpDemandesRecuesRepository);
    // #8 : le prestataire évalue ses demandes terminées (revue en double aveugle).
    expect(TestBed.inject(REVUES_DEMANDES_REPOSITORY)).toBeInstanceOf(HttpRevuesDemandesRepository);
  });

  describe('profil', () => {
    it('lit le profil du compte connecté sur /users/me (identité tirée du jeton, pas du stockage local)', () => {
      let profil: unknown;
      TestBed.inject(PROFIL_PRESTATAIRE_REPOSITORY).monProfil().subscribe((p) => (profil = p));
      const req = http.expectOne(`${API}/users/me`);
      expect(req.request.method).toBe('GET');
      req.flush(PROFIL_API);
      expect(profil).toEqual({
        id: 'u1', nom: 'Awa Koné', email: 'awa@exemple.ci', telephone: '+225 01 02 03 04',
        photoUrl: 'https://exemple.ci/awa.jpg', quartierNom: 'Cocody', noteMoyenne: 4.6, nbEvaluations: 12,
        services: [
          { id: 's1', categorie: 'PLOMBERIE', titre: 'Fuites', description: 'À domicile', tarif: 5000, disponible: true },
          { id: 's2', categorie: 'ELECTRICITE', titre: 'Prises', description: null, tarif: null, disponible: false },
        ],
        evaluations: [{ id: 'e1', evaluateurNom: 'Koffi', note: 5, commentaire: null, createdAt: '2026-12-01T09:00:00' }],
      });
    });

    it('traite une photo, un téléphone ou un quartier vides ou absents comme absents', () => {
      let profil: ProfilPrestataire | undefined;
      TestBed.inject(PROFIL_PRESTATAIRE_REPOSITORY).monProfil().subscribe((p) => (profil = p));
      http.expectOne(`${API}/users/me`).flush({
        ...PROFIL_API, photoUrl: '   ', telephone: '', quartierNom: undefined, services: null, evaluations: undefined,
      });
      expect(profil?.photoUrl).toBeNull();
      expect(profil?.telephone).toBeNull();
      expect(profil?.quartierNom).toBeNull();
      expect(profil?.services).toEqual([]);
      expect(profil?.evaluations).toEqual([]);
    });

    it('envoie la mise à jour en PUT /users/me et renvoie le profil enregistré par le serveur', () => {
      let profil: { nom: string } | undefined;
      TestBed.inject(PROFIL_PRESTATAIRE_REPOSITORY)
        .mettreAJour({ nom: 'Awa K.', telephone: '', photoUrl: 'https://exemple.ci/nouvelle.jpg' })
        .subscribe((p) => (profil = p));
      const req = http.expectOne(`${API}/users/me`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({ nom: 'Awa K.', telephone: '', photoUrl: 'https://exemple.ci/nouvelle.jpg' });
      req.flush({ ...PROFIL_API, nom: 'Awa K.' });
      expect(profil?.nom).toBe('Awa K.');
    });

    it('ne reprend des statistiques que les compteurs fiables (backend #27 : les autres comptent des statuts inexistants)', () => {
      let stats: unknown;
      TestBed.inject(PROFIL_PRESTATAIRE_REPOSITORY).mesStatistiques().subscribe((s) => (stats = s));
      const req = http.expectOne(`${API}/users/me/stats`);
      expect(req.request.method).toBe('GET');
      req.flush({ totalDemandes: 17, demandesAcceptees: 0, demandesTerminees: 11, demandesRefusees: 0, tauxAcceptation: 64 });
      expect(stats).toEqual({ totalDemandes: 17, demandesTerminees: 11 });
    });
  });

  describe('confiance', () => {
    it('lit le Trust Score du prestataire sur /prestataires/{id}/trust-score', () => {
      let score: unknown;
      TestBed.inject(CONFIANCE_PRESTATAIRE_REPOSITORY).trustScore('u 1').subscribe((s) => (score = s));
      const req = http.expectOne(`${API}/prestataires/u%201/trust-score`);
      expect(req.request.method).toBe('GET');
      const reponse = {
        prestataireId: 'u 1', statut: 'CALCULE', score: 78, couverture: 85,
        metriques: [
          { code: 'NOTE', poids: 30, statut: 'DISPONIBLE', valeur: 90, observations: 12 },
          { code: 'TEMPS_REPONSE', poids: 15, statut: 'INDISPONIBLE', valeur: null, observations: null },
        ],
      };
      req.flush(reponse);
      expect(score).toEqual(reponse);
    });

    it('lit le dossier KYC du prestataire connecté sur /prestataires/kyc', () => {
      let dossier: unknown;
      TestBed.inject(CONFIANCE_PRESTATAIRE_REPOSITORY).monDossierKyc().subscribe((d) => (dossier = d));
      const req = http.expectOne(`${API}/prestataires/kyc`);
      expect(req.request.method).toBe('GET');
      req.flush({ statut: 'NOT_SUBMITTED' });
      expect(dossier).toEqual({ statut: 'NOT_SUBMITTED', typeDocument: null, soumisLe: null, decideLe: null, motifRefus: null });
    });
  });

  describe('services', () => {
    it('lit les services du compte connecté dans son profil (/users/me)', () => {
      let services: unknown;
      TestBed.inject(SERVICES_PRESTATAIRE_REPOSITORY).mesServices().subscribe((s) => (services = s));
      http.expectOne(`${API}/users/me`).flush(PROFIL_API);
      expect((services as { id: string }[]).map((s) => s.id)).toEqual(['s1', 's2']);
    });

    it('publie un service en POST /services avec exactement le contrat CreateServiceRequest', () => {
      let termine = false;
      TestBed.inject(SERVICES_PRESTATAIRE_REPOSITORY)
        .publier({ categorie: 'JARDINAGE', titre: 'Taille de haies', description: null, tarif: 3000 })
        .subscribe({ complete: () => (termine = true) });
      const req = http.expectOne(`${API}/services`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ categorie: 'JARDINAGE', titre: 'Taille de haies', description: null, tarif: 3000 });
      req.flush({ id: 's9' }, { status: 201, statusText: 'Created' });
      expect(termine).toBeTrue();
    });
  });

  describe('demandes reçues', () => {
    it('liste les demandes reçues sur /demandes/recues', () => {
      let demandes: unknown;
      TestBed.inject(DEMANDES_RECUES_REPOSITORY).lister().subscribe((d) => (demandes = d));
      const req = http.expectOne(`${API}/demandes/recues`);
      expect(req.request.method).toBe('GET');
      req.flush([DEMANDE_API, { ...DEMANDE_API, id: 'd2', description: undefined, adresse: null, updatedAt: null }]);
      expect(demandes).toEqual([
        {
          id: 'd1', clientId: 'c1', clientNom: 'Koffi A.', prestataireId: 'u1', prestataireNom: 'Awa Koné',
          categorie: 'PLOMBERIE', titre: 'Fuite', description: 'Sous l’évier', adresse: 'Angré', statut: 'OUVERTE',
          createdAt: '2026-12-20T10:30:00', updatedAt: '2026-12-20T10:30:00',
        },
        {
          id: 'd2', clientId: 'c1', clientNom: 'Koffi A.', prestataireId: 'u1', prestataireNom: 'Awa Koné',
          categorie: 'PLOMBERIE', titre: 'Fuite', description: null, adresse: null, statut: 'OUVERTE',
          createdAt: '2026-12-20T10:30:00', updatedAt: null,
        },
      ]);
    });

    it('change le statut en PUT /demandes/{id}/statut et renvoie la demande enregistrée', () => {
      let demande: { statut: string } | undefined;
      TestBed.inject(DEMANDES_RECUES_REPOSITORY).changerStatut('d1', 'EN_COURS').subscribe((d) => (demande = d));
      const req = http.expectOne(`${API}/demandes/d1/statut`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({ statut: 'EN_COURS' });
      req.flush({ ...DEMANDE_API, statut: 'EN_COURS' });
      expect(demande?.statut).toBe('EN_COURS');
    });
  });
});
