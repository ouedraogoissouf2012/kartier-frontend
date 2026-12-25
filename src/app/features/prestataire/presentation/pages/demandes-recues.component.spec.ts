import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatSnackBar } from '@angular/material/snack-bar';
import { DemandesRecuesComponent } from './demandes-recues.component';
import { environment } from '../../../../../environments/environment';

const API = environment.apiUrl;

const makeDemande = (overrides: Partial<{
  id: string;
  statut: 'OUVERTE' | 'EN_COURS' | 'TERMINEE' | 'ANNULEE';
  categorie: string;
}> = {}) => ({
  id:           overrides.id        ?? 'd1',
  clientNom:    'Fatou Traoré',
  categorie:    overrides.categorie ?? 'PLOMBERIE',
  titre:        'Fuite sous l\'évier',
  description:  'Urgence, fuite importante.',
  adresse:      'Cocody, Abidjan',
  statut:       overrides.statut    ?? 'OUVERTE',
  createdAt:    '2025-03-01T10:00:00Z',
});

describe('DemandesRecuesComponent', () => {
  let fixture: ComponentFixture<DemandesRecuesComponent>;
  let component: DemandesRecuesComponent;
  let http: HttpTestingController;
  let snackBarSpy: jasmine.SpyObj<MatSnackBar>;

  beforeEach(async () => {
    snackBarSpy = jasmine.createSpyObj('MatSnackBar', ['open']);

    await TestBed.configureTestingModule({
      imports: [DemandesRecuesComponent, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    })
    .overrideComponent(DemandesRecuesComponent, {
      add: { providers: [{ provide: MatSnackBar, useValue: snackBarSpy }] },
    })
    .compileComponents();

    fixture   = TestBed.createComponent(DemandesRecuesComponent);
    component = fixture.componentInstance;
    http      = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  // ── DR-01 : OUVERTE → pill bleue "1 ouvertes" ───────────────────────────

  it('DR-01 : affiche la pill "1 ouvertes" quand il y a 1 demande OUVERTE', () => {
    fixture.detectChanges();
    http.expectOne(`${API}/demandes/recues`).flush([makeDemande({ statut: 'OUVERTE' })]);
    fixture.detectChanges();

    expect(component.countByStatut('OUVERTE')).toBe(1);
    const pill: HTMLElement = fixture.nativeElement.querySelector('.dr__pill--blue');
    expect(pill?.textContent).toContain('1 ouvertes');
  });

  // ── DR-02 : Accepter → PUT + statut passe à EN_COURS ─────────────────────

  it('DR-02 : accepter une demande envoie PUT et change statut en EN_COURS', fakeAsync(() => {
    fixture.detectChanges();
    http.expectOne(`${API}/demandes/recues`).flush([makeDemande({ id: 'd1', statut: 'OUVERTE' })]);
    fixture.detectChanges();

    const demande = component.demandes[0];
    component.updateStatut(demande, 'EN_COURS');
    tick();

    const req = http.expectOne(`${API}/demandes/d1/statut`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ statut: 'EN_COURS' });
    req.flush({});
    tick();

    expect(demande.statut).toBe('EN_COURS');
  }));

  // ── DR-03 : Refuser → PUT + statut passe à ANNULEE ───────────────────────

  it('DR-03 : refuser une demande envoie PUT et change statut en ANNULEE', fakeAsync(() => {
    fixture.detectChanges();
    http.expectOne(`${API}/demandes/recues`).flush([makeDemande({ id: 'd2', statut: 'OUVERTE' })]);
    fixture.detectChanges();

    const demande = component.demandes[0];
    component.updateStatut(demande, 'ANNULEE');
    tick();

    const req = http.expectOne(`${API}/demandes/d2/statut`);
    req.flush({});
    tick();

    expect(demande.statut).toBe('ANNULEE');
  }));

  // ── DR-04 : Marquer terminée → PUT + statut passe à TERMINEE ─────────────

  it('DR-04 : marquer terminée envoie PUT et change statut en TERMINEE', fakeAsync(() => {
    fixture.detectChanges();
    http.expectOne(`${API}/demandes/recues`).flush([makeDemande({ id: 'd3', statut: 'EN_COURS' })]);
    fixture.detectChanges();

    const demande = component.demandes[0];
    component.updateStatut(demande, 'TERMINEE');
    tick();

    const req = http.expectOne(`${API}/demandes/d3/statut`);
    req.flush({});
    tick();

    expect(demande.statut).toBe('TERMINEE');
  }));

  // ── DR-05 : countByStatut ────────────────────────────────────────────────

  it('DR-05 : countByStatut retourne le bon compte pour chaque statut', () => {
    fixture.detectChanges();
    http.expectOne(`${API}/demandes/recues`).flush([
      makeDemande({ id: 'd1', statut: 'OUVERTE' }),
      makeDemande({ id: 'd2', statut: 'OUVERTE' }),
      makeDemande({ id: 'd3', statut: 'OUVERTE' }),
      makeDemande({ id: 'd4', statut: 'EN_COURS' }),
      makeDemande({ id: 'd5', statut: 'TERMINEE' }),
    ]);
    fixture.detectChanges();

    expect(component.countByStatut('OUVERTE')).toBe(3);
    expect(component.countByStatut('EN_COURS')).toBe(1);
    expect(component.countByStatut('TERMINEE')).toBe(1);
    expect(component.countByStatut('ANNULEE')).toBe(0);
  });

  // ── Snackbar message selon statut ────────────────────────────────────────

  it('affiche le snackbar "Demande acceptée" après une mise à jour EN_COURS', fakeAsync(() => {
    snackBarSpy.open.calls.reset();
    fixture.detectChanges();
    http.expectOne(`${API}/demandes/recues`).flush([makeDemande({ id: 'd1', statut: 'OUVERTE' })]);

    component.updateStatut(component.demandes[0], 'EN_COURS');
    http.expectOne(`${API}/demandes/d1/statut`).flush({});
    tick();

    expect(snackBarSpy.open).toHaveBeenCalledWith('Demande acceptée', 'OK', jasmine.any(Object));
  }));

  it('affiche le snackbar "Prestation marquée terminée" après une mise à jour TERMINEE', fakeAsync(() => {
    snackBarSpy.open.calls.reset();
    fixture.detectChanges();
    http.expectOne(`${API}/demandes/recues`).flush([makeDemande({ id: 'd1', statut: 'EN_COURS' })]);

    component.updateStatut(component.demandes[0], 'TERMINEE');
    http.expectOne(`${API}/demandes/d1/statut`).flush({});
    tick();

    expect(snackBarSpy.open).toHaveBeenCalledWith('Prestation marquée terminée', 'OK', jasmine.any(Object));
  }));

  it('affiche le snackbar "Demande refusée" après une mise à jour ANNULEE', fakeAsync(() => {
    snackBarSpy.open.calls.reset();
    fixture.detectChanges();
    http.expectOne(`${API}/demandes/recues`).flush([makeDemande({ id: 'd1', statut: 'OUVERTE' })]);

    component.updateStatut(component.demandes[0], 'ANNULEE');
    http.expectOne(`${API}/demandes/d1/statut`).flush({});
    tick();

    expect(snackBarSpy.open).toHaveBeenCalledWith('Demande refusée', 'OK', jasmine.any(Object));
  }));

  // ── getStatutLabel ────────────────────────────────────────────────────────

  it('getStatutLabel retourne les libellés français corrects', () => {
    expect(component.getStatutLabel('OUVERTE')).toBe('Ouverte');
    expect(component.getStatutLabel('EN_COURS')).toBe('En cours');
    expect(component.getStatutLabel('TERMINEE')).toBe('Terminée');
    expect(component.getStatutLabel('ANNULEE')).toBe('Annulée');
  });

  it('getStatutLabel retourne la valeur brute pour un statut inconnu', () => {
    expect(component.getStatutLabel('INCONNU')).toBe('INCONNU');
  });

  // ── getCatEmoji ───────────────────────────────────────────────────────────

  it('getCatEmoji retourne l\'emoji correct pour PLOMBERIE', () => {
    expect(component.getCatEmoji('PLOMBERIE')).toBe('🔧');
  });

  it('getCatEmoji retourne ⚙️ pour une catégorie inconnue', () => {
    expect(component.getCatEmoji('INCONNUE')).toBe('⚙️');
  });

  // ── Erreur HTTP ───────────────────────────────────────────────────────────

  it('gère une erreur HTTP 500 lors du chargement sans crash', () => {
    fixture.detectChanges();
    http.expectOne(`${API}/demandes/recues`).error(new ProgressEvent('error'));
    fixture.detectChanges();

    expect(component.loading).toBeFalse();
    expect(component.demandes.length).toBe(0);
  });
});
