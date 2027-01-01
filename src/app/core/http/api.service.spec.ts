import { TestBed } from '@angular/core/testing';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpEventType,
  HttpParams,
  HttpResponse,
  provideHttpClient,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApiService } from './api.service';
import { environment } from '../../../environments/environment';

/**
 * ApiService est la passerelle HTTP unique vers l'API Kartier : chaque repository et page
 * passe par elle. Son contrat : préfixer le chemin par `environment.apiUrl`, utiliser le
 * bon verbe, transmettre corps et paramètres sans les altérer, et propager les erreurs.
 */
describe('ApiService', () => {
  let service: ApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it("get() appelle l'URL de l'API préfixée et émet le corps de la réponse", () => {
    let recu: unknown;

    service.get<{ id: number }>('/services/42').subscribe((r) => (recu = r));

    const req = http.expectOne({ method: 'GET', url: `${environment.apiUrl}/services/42` });
    expect(req.request.params.keys()).toEqual([]);
    req.flush({ id: 42 });
    expect(recu).toEqual({ id: 42 });
  });

  it('get() transmet les paramètres de requête tels quels', () => {
    const params = new HttpParams().set('lat', 5.35).set('lon', -4.01).set('rayon', 5);

    service.get('/services/search', params).subscribe();

    const req = http.expectOne(
      (r) => r.method === 'GET' && r.url === `${environment.apiUrl}/services/search`,
    );
    expect(req.request.urlWithParams).toBe(
      `${environment.apiUrl}/services/search?lat=5.35&lon=-4.01&rayon=5`,
    );
    req.flush([]);
  });

  it('post() envoie le corps inchangé et émet la réponse', () => {
    const corps = { email: 'client@exemple.ci', password: 'valeur-factice' };
    let recu: unknown;

    service.post<{ token: string }>('/auth/login', corps).subscribe((r) => (recu = r));

    const req = http.expectOne({ method: 'POST', url: `${environment.apiUrl}/auth/login` });
    expect(req.request.body).toEqual(corps);
    req.flush({ token: 'jeton' });
    expect(recu).toEqual({ token: 'jeton' });
  });

  it('put() envoie le corps inchangé', () => {
    const corps = { statut: 'ACCEPTEE' };

    service.put('/demandes/7/statut', corps).subscribe();

    const req = http.expectOne({ method: 'PUT', url: `${environment.apiUrl}/demandes/7/statut` });
    expect(req.request.body).toEqual(corps);
    req.flush(null);
  });

  it('delete() appelle le verbe DELETE sans corps', () => {
    service.delete('/services/7').subscribe();

    const req = http.expectOne({ method: 'DELETE', url: `${environment.apiUrl}/services/7` });
    expect(req.request.body).toBeNull();
    req.flush(null);
  });

  it('fichier() lit un corps binaire et garde les en-têtes de la réponse (type annoncé par le serveur)', () => {
    let recu: HttpResponse<Blob> | undefined;
    const contenu = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: 'image/png' });

    service.fichier('/admin/users/7/kyc-document').subscribe((r) => (recu = r));

    const req = http.expectOne({ method: 'GET', url: `${environment.apiUrl}/admin/users/7/kyc-document` });
    expect(req.request.responseType).toBe('blob');
    req.flush(contenu, { headers: { 'Content-Type': 'image/png' } });
    expect(recu?.body).toBe(contenu);
    expect(recu?.headers.get('Content-Type')).toBe('image/png');
  });

  it('envoyerFormulaire() poste le formulaire multipart tel quel et émet la progression puis la réponse', () => {
    const formulaire = new FormData();
    formulaire.append('document', new Blob([new Uint8Array([1, 2, 3])], { type: 'application/pdf' }), 'piece.pdf');
    const evenements: HttpEvent<{ statut: string }>[] = [];

    service.envoyerFormulaire<{ statut: string }>('/prestataires/kyc/submit', formulaire).subscribe((e) => evenements.push(e));

    const req = http.expectOne({ method: 'POST', url: `${environment.apiUrl}/prestataires/kyc/submit` });
    expect(req.request.body).toBe(formulaire);
    expect(req.request.reportProgress).toBeTrue();
    // Aucun type imposé : le navigateur pose lui-même « multipart/form-data » avec la frontière du formulaire.
    expect(req.request.headers.has('Content-Type')).toBeFalse();
    req.event({ type: HttpEventType.UploadProgress, loaded: 2, total: 4 });
    req.flush({ statut: 'PENDING' });
    expect(evenements.map((e) => e.type)).toEqual([HttpEventType.Sent, HttpEventType.UploadProgress, HttpEventType.Response]);
    expect((evenements[2] as HttpResponse<{ statut: string }>).body).toEqual({ statut: 'PENDING' });
  });

  it("propage l'erreur HTTP à l'appelant au lieu de l'avaler", () => {
    let erreur: HttpErrorResponse | undefined;
    let succes = false;

    service.get('/users/me').subscribe({
      next: () => (succes = true),
      error: (e: HttpErrorResponse) => (erreur = e),
    });

    http
      .expectOne({ method: 'GET', url: `${environment.apiUrl}/users/me` })
      .flush({ message: 'indisponible' }, { status: 503, statusText: 'Service Unavailable' });
    expect(succes).toBeFalse();
    expect(erreur?.status).toBe(503);
  });
});
