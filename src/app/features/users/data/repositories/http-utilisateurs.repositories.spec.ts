import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../../environments/environment';
import { messageErreurHttp } from '../../../../core/http/message-erreur';
import { refus, validation } from '../../domain/models/dossier-kyc.model';
import {
  COMPTES_REPOSITORY,
  KYC_ADMIN_REPOSITORY,
  PROFILS_PUBLICS_REPOSITORY,
  TRUST_SCORES_REPOSITORY,
} from '../../domain/repositories/utilisateurs.repositories';
import { provideDepotsUtilisateurs } from '../provide-depots-utilisateurs';
import { HttpComptesRepository } from './http-comptes.repository';
import { HttpKycAdminRepository } from './http-kyc-admin.repository';
import { HttpProfilsPublicsRepository } from './http-profils-publics.repository';
import { HttpTrustScoresRepository } from './http-trust-scores.repository';

const API = environment.apiUrl;

/** Réponse réelle de `GET /admin/users` (`UserAdminResponse`, backend main). */
const COMPTE_API = {
  id: 'p1', nom: 'Awa Koné', email: 'awa@exemple.ci', telephone: '+225 07 00 00 01', role: 'PRESTATAIRE',
  actif: true, verifie: false, createdAt: '2026-12-01T09:00:00.123456',
};

/** `DossierKycResponse` (`GET /admin/kyc?statut=…`, `PUT /admin/users/{id}/kyc-status`). */
const DOSSIER_API = {
  prestataireId: 'p1', statut: 'PENDING', typeDocument: 'PNG', soumisLe: '2026-12-20T10:30:00', decideLe: null,
  decidePar: null, motifRefus: null,
};

/** `TrustScoreResponse` (`GET /prestataires/{id}/trust-score`). */
const TRUST_SCORE_API = {
  prestataireId: 'p1', statut: 'CALCULE', score: 64, couverture: 60,
  metriques: [{ code: 'NOTE', poids: 35, statut: 'DISPONIBLE', valeur: 90, observations: 4 }],
};

/** `PrestataireProfileResponse` (`GET /users/{id}/profile`). */
const PROFIL_API = {
  id: 'p1', nom: 'Awa Koné', email: 'awa@exemple.ci', telephone: null, photoUrl: null, quartierNom: 'Cocody, Abidjan',
  noteMoyenne: 4.5, nbEvaluations: 2,
  services: [{ id: 's1', categorie: 'PLOMBERIE', titre: 'Fuites', description: 'À domicile', tarif: 5000, disponible: true }],
  evaluations: [],
};

describe("Dépôts HTTP de l'administration des utilisateurs", () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideDepotsUtilisateurs()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lie chaque port à son implémentation HTTP', () => {
    expect(TestBed.inject(COMPTES_REPOSITORY)).toBeInstanceOf(HttpComptesRepository);
    expect(TestBed.inject(KYC_ADMIN_REPOSITORY)).toBeInstanceOf(HttpKycAdminRepository);
    expect(TestBed.inject(TRUST_SCORES_REPOSITORY)).toBeInstanceOf(HttpTrustScoresRepository);
    expect(TestBed.inject(PROFILS_PUBLICS_REPOSITORY)).toBeInstanceOf(HttpProfilsPublicsRepository);
  });

  describe('comptes', () => {
    it('lit tous les comptes et les traduit', () => {
      let comptes: unknown;
      TestBed.inject(COMPTES_REPOSITORY).lister().subscribe((c) => (comptes = c));
      const req = http.expectOne(`${API}/admin/users`);
      expect(req.request.method).toBe('GET');
      req.flush([COMPTE_API]);
      expect(comptes).toEqual([{
        id: 'p1', nom: 'Awa Koné', email: 'awa@exemple.ci', telephone: '+225 07 00 00 01', role: 'PRESTATAIRE',
        actif: true, verifie: false, createdAt: '2026-12-01T09:00:00.123456',
      }]);
    });

    it('traite un téléphone ou une date d’inscription absents ou vides comme absents', () => {
      let comptes: unknown[] = [];
      TestBed.inject(COMPTES_REPOSITORY).lister().subscribe((c) => (comptes = [...c]));
      const { telephone: _t, createdAt: _c, ...sansFacultatifs } = COMPTE_API;
      http.expectOne(`${API}/admin/users`).flush([{ ...COMPTE_API, telephone: '  ', createdAt: null }, sansFacultatifs]);
      for (const c of comptes) {
        expect(c).toEqual(jasmine.objectContaining({ telephone: null, createdAt: null }));
      }
    });

    it('bascule l’activation par PUT sans corps et renvoie le compte enregistré', () => {
      let compte: unknown;
      TestBed.inject(COMPTES_REPOSITORY).basculerActivation('p 1/x').subscribe((c) => (compte = c));
      const req = http.expectOne(`${API}/admin/users/p%201%2Fx/toggle-actif`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toBeNull();
      req.flush({ ...COMPTE_API, actif: false });
      expect(compte).toEqual(jasmine.objectContaining({ id: 'p1', actif: false }));
    });

    it('bascule le badge « vérifié » par PUT sans corps et renvoie le compte enregistré', () => {
      let compte: unknown;
      TestBed.inject(COMPTES_REPOSITORY).basculerVerification('p1').subscribe((c) => (compte = c));
      const req = http.expectOne(`${API}/admin/users/p1/toggle-verifie`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toBeNull();
      req.flush({ ...COMPTE_API, verifie: true });
      expect(compte).toEqual(jasmine.objectContaining({ id: 'p1', verifie: true }));
    });
  });

  describe('KYC', () => {
    it('réunit les dossiers des trois statuts enregistrés (PENDING, APPROVED, REJECTED), dans cet ordre', () => {
      let dossiers: unknown;
      TestBed.inject(KYC_ADMIN_REPOSITORY).dossiers().subscribe((d) => (dossiers = d));
      const requetes = http.match((r) => r.url === `${API}/admin/kyc`);
      expect(requetes.map((r) => r.request.method)).toEqual(['GET', 'GET', 'GET']);
      expect(requetes.map((r) => r.request.params.get('statut'))).toEqual(['PENDING', 'APPROVED', 'REJECTED']);
      requetes[1].flush([{ ...DOSSIER_API, prestataireId: 'p2', statut: 'APPROVED', decideLe: '2026-12-21T08:00:00', decidePar: 'a1' }]);
      requetes[0].flush([DOSSIER_API]);
      expect(dossiers).toBeUndefined();
      requetes[2].flush([{ ...DOSSIER_API, prestataireId: 'p3', statut: 'REJECTED', motifRefus: 'Photo floue' }]);
      expect(dossiers).toEqual([
        { prestataireId: 'p1', statut: 'PENDING', typeDocument: 'PNG', soumisLe: '2026-12-20T10:30:00', decideLe: null, motifRefus: null },
        jasmine.objectContaining({ prestataireId: 'p2', statut: 'APPROVED', decideLe: '2026-12-21T08:00:00' }),
        jasmine.objectContaining({ prestataireId: 'p3', statut: 'REJECTED', motifRefus: 'Photo floue' }),
      ]);
    });

    it('échoue si l’une des trois listes échoue : un statut manquant serait pris pour « non soumis »', () => {
      let erreur: unknown;
      TestBed.inject(KYC_ADMIN_REPOSITORY).dossiers().subscribe({ error: (e) => (erreur = e) });
      const requetes = http.match((r) => r.url === `${API}/admin/kyc`);
      requetes[0].flush([DOSSIER_API]);
      requetes[1].flush({ status: 403, message: 'Accès refusé' }, { status: 403, statusText: 'Forbidden' });
      expect((erreur as HttpErrorResponse).status).toBe(403);
      expect(requetes[2].cancelled).toBeTrue();
    });

    it('lit la pièce en binaire, avec le type annoncé par le serveur', () => {
      let piece: { contenu: Blob; typeMime: string } | undefined;
      TestBed.inject(KYC_ADMIN_REPOSITORY).piece('p1').subscribe((p) => (piece = p));
      const req = http.expectOne(`${API}/admin/users/p1/kyc-document`);
      expect(req.request.method).toBe('GET');
      expect(req.request.responseType).toBe('blob');
      // Le type vient de l'en-tête de la réponse (ici absent du Blob lui-même).
      const contenu = new Blob([new Uint8Array([0xff, 0xd8, 0xff])]);
      req.flush(contenu, { headers: { 'Content-Type': 'image/jpeg' } });
      expect(piece?.contenu).toBe(contenu);
      expect(piece?.typeMime).toBe('image/jpeg');
    });

    it('sans type annoncé, la pièce n’a pas de type (elle ne sera pas affichée)', () => {
      let piece: { typeMime: string } | undefined;
      TestBed.inject(KYC_ADMIN_REPOSITORY).piece('p1').subscribe((p) => (piece = p));
      http.expectOne(`${API}/admin/users/p1/kyc-document`).flush(new Blob([new Uint8Array([1, 2])]));
      expect(piece?.typeMime).toBe('');
    });

    it('rend lisible le message d’un refus du serveur sur la pièce (corps JSON reçu en binaire)', async () => {
      const erreur = new Promise<unknown>((ok) => TestBed.inject(KYC_ADMIN_REPOSITORY).piece('p1').subscribe({ error: ok }));
      http.expectOne(`${API}/admin/users/p1/kyc-document`).flush(
        new Blob([JSON.stringify({ status: 404, message: "Aucune pièce d'identité soumise par cet utilisateur" })]),
        { status: 404, statusText: 'Not Found' },
      );
      expect(messageErreurHttp(await erreur, 'défaut')).toBe("Aucune pièce d'identité soumise par cet utilisateur");
    });

    it('envoie une validation sans motif et renvoie le dossier enregistré', () => {
      let dossier: unknown;
      TestBed.inject(KYC_ADMIN_REPOSITORY).decider('p1', validation()).subscribe((d) => (dossier = d));
      const req = http.expectOne(`${API}/admin/users/p1/kyc-status`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({ statut: 'APPROVED' });
      req.flush({ ...DOSSIER_API, statut: 'APPROVED', decideLe: '2026-12-21T08:00:00', decidePar: 'a1' });
      expect(dossier).toEqual(jasmine.objectContaining({ statut: 'APPROVED', decideLe: '2026-12-21T08:00:00' }));
    });

    it('envoie un refus avec son motif', () => {
      TestBed.inject(KYC_ADMIN_REPOSITORY).decider('p1', refus('  Photo illisible ')).subscribe();
      const req = http.expectOne(`${API}/admin/users/p1/kyc-status`);
      expect(req.request.body).toEqual({ statut: 'REJECTED', motif: 'Photo illisible' });
      req.flush({ ...DOSSIER_API, statut: 'REJECTED', motifRefus: 'Photo illisible' });
    });
  });

  it('lit le Trust Score d’un prestataire et n’en garde que le résumé', () => {
    let resume: unknown;
    TestBed.inject(TRUST_SCORES_REPOSITORY).trustScore('p1').subscribe((t) => (resume = t));
    const req = http.expectOne(`${API}/prestataires/p1/trust-score`);
    expect(req.request.method).toBe('GET');
    req.flush(TRUST_SCORE_API);
    expect(resume).toEqual({ prestataireId: 'p1', statut: 'CALCULE', score: 64, couverture: 60 });
  });

  it('traite un Trust Score absent (non calculé) comme absent, et zéro comme zéro', () => {
    const resumes: unknown[] = [];
    const depot = TestBed.inject(TRUST_SCORES_REPOSITORY);
    depot.trustScore('p1').subscribe((t) => resumes.push(t));
    depot.trustScore('p2').subscribe((t) => resumes.push(t));
    http.expectOne(`${API}/prestataires/p1/trust-score`).flush({ ...TRUST_SCORE_API, statut: 'NON_CALCULE', score: null });
    http.expectOne(`${API}/prestataires/p2/trust-score`).flush({ ...TRUST_SCORE_API, prestataireId: 'p2', score: 0 });
    expect(resumes).toEqual([
      jasmine.objectContaining({ statut: 'NON_CALCULE', score: null }),
      jasmine.objectContaining({ prestataireId: 'p2', score: 0 }),
    ]);
  });

  it('lit le profil public d’un prestataire', () => {
    let profil: unknown;
    TestBed.inject(PROFILS_PUBLICS_REPOSITORY).profil('p1').subscribe((p) => (profil = p));
    const req = http.expectOne(`${API}/users/p1/profile`);
    expect(req.request.method).toBe('GET');
    req.flush(PROFIL_API);
    expect(profil).toEqual({
      prestataireId: 'p1', quartierNom: 'Cocody, Abidjan', noteMoyenne: 4.5, nbEvaluations: 2,
      services: [{ id: 's1', categorie: 'PLOMBERIE', titre: 'Fuites', tarif: 5000, disponible: true }],
    });
  });

  it('traite un quartier, une note, un tarif ou des services absents comme absents', () => {
    let profil: unknown;
    TestBed.inject(PROFILS_PUBLICS_REPOSITORY).profil('p1').subscribe((p) => (profil = p));
    http.expectOne(`${API}/users/p1/profile`).flush({
      ...PROFIL_API, quartierNom: ' ', noteMoyenne: null, nbEvaluations: 0,
      services: [{ ...PROFIL_API.services[0], tarif: null }],
    });
    expect(profil).toEqual(jasmine.objectContaining({
      quartierNom: null, noteMoyenne: null, services: [jasmine.objectContaining({ tarif: null })],
    }));
    TestBed.inject(PROFILS_PUBLICS_REPOSITORY).profil('p1').subscribe((p) => (profil = p));
    http.expectOne(`${API}/users/p1/profile`).flush({ ...PROFIL_API, services: null });
    expect(profil).toEqual(jasmine.objectContaining({ services: [] }));
  });
});
