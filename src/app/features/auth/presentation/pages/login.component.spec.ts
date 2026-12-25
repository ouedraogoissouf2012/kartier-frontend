import { ComponentFixture, TestBed, fakeAsync, tick, flush } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatSnackBar } from '@angular/material/snack-bar';
import { LoginComponent } from './login.component';
import { environment } from '../../../../../environments/environment';
import { appliquerThemeDeTest, couleurDe } from '../../../../core/theme/testing/theme-de-test';

const API = environment.apiUrl;

const fakeAuthResponse = (role: 'CLIENT' | 'PRESTATAIRE' | 'ADMIN') => ({
  token: 'tok_' + role,
  userId: 'u1',
  nom: 'Ama Koné',
  email: 'ama@test.ci',
  role,
});

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let component: LoginComponent;
  let http: HttpTestingController;
  let router: Router;
  let snackBarSpy: jasmine.SpyObj<MatSnackBar>;

  beforeEach(async () => {
    localStorage.clear();
    snackBarSpy = jasmine.createSpyObj('MatSnackBar', ['open']);

    await TestBed.configureTestingModule({
      imports: [LoginComponent, NoopAnimationsModule],
      providers: [
        provideRouter([
          { path: 'client',       loadComponent: () => import('../../../client/presentation/pages/client-dashboard.component').then(m => m.ClientDashboardComponent) },
          { path: 'prestataire',  loadComponent: () => import('../../../prestataire/presentation/pages/prestataire-dashboard.component').then(m => m.PrestataireDashboardComponent) },
          { path: 'dashboard',    loadComponent: () => import('../../../dashboard/presentation/pages/dashboard.component').then(m => m.DashboardComponent) },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    })
    .overrideComponent(LoginComponent, {
      add: { providers: [{ provide: MatSnackBar, useValue: snackBarSpy }] },
    })
    .compileComponents();

    fixture   = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    http      = TestBed.inject(HttpTestingController);
    router    = TestBed.inject(Router);

    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  // ── LG-01 : formulaire vide → bouton désactivé, aucun appel HTTP ─────────

  it('LG-01 : le bouton submit est désactivé et aucun appel HTTP n\'est émis si le formulaire est vide', () => {
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('[type="submit"]');
    expect(btn.disabled).toBeTrue();
    expect(component.form.invalid).toBeTrue();
    // afterEach vérifie qu'aucune requête n'a été faite
  });

  // ── LG-02 : email invalide → bouton désactivé ────────────────────────────

  it('LG-02 : le bouton submit est désactivé avec un email mal formé', () => {
    component.form.setValue({ email: 'pasunmail', password: 'secret123' });
    fixture.detectChanges();

    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('[type="submit"]');
    expect(btn.disabled).toBeTrue();
    expect(component.form.get('email')?.invalid).toBeTrue();
  });

  // ── LG-03 : login CLIENT → navigate('/client') ───────────────────────────

  it('LG-03 : redirige vers /client après une connexion réussie avec rôle CLIENT', fakeAsync(() => {
    spyOn(router, 'navigate');
    component.form.setValue({ email: 'ama@test.ci', password: 'pass1234' });
    component.onSubmit();

    http.expectOne(`${API}/auth/login`).flush(fakeAuthResponse('CLIENT'));
    tick();

    expect(router.navigate).toHaveBeenCalledWith(['/client']);
  }));

  // ── LG-04 : login PRESTATAIRE → navigate('/prestataire') ─────────────────

  it('LG-04 : redirige vers /prestataire après une connexion réussie avec rôle PRESTATAIRE', fakeAsync(() => {
    spyOn(router, 'navigate');
    component.form.setValue({ email: 'koffi@test.ci', password: 'pass1234' });
    component.onSubmit();

    http.expectOne(`${API}/auth/login`).flush(fakeAuthResponse('PRESTATAIRE'));
    tick();

    expect(router.navigate).toHaveBeenCalledWith(['/prestataire']);
  }));

  // ── LG-05 : login ADMIN → navigate('/dashboard') ─────────────────────────

  it('LG-05 : redirige vers /dashboard après une connexion réussie avec rôle ADMIN', fakeAsync(() => {
    spyOn(router, 'navigate');
    component.form.setValue({ email: 'admin@kartier.ci', password: 'admin123' });
    component.onSubmit();

    http.expectOne(`${API}/auth/login`).flush(fakeAuthResponse('ADMIN'));
    tick();

    expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
  }));

  // ── LG-06 : erreur 401 → snackbar "Email ou mot de passe incorrect" ───────

  it('LG-06 : affiche un snackbar avec "Email ou mot de passe incorrect" sur une erreur 401', fakeAsync(() => {
    component.form.setValue({ email: 'ama@test.ci', password: 'mauvais' });
    component.onSubmit();

    http.expectOne(`${API}/auth/login`).flush(
      { message: 'Unauthorized' },
      { status: 401, statusText: 'Unauthorized' },
    );
    tick();

    expect(snackBarSpy.open).toHaveBeenCalledWith(
      'Email ou mot de passe incorrect',
      'Fermer',
      jasmine.any(Object),
    );
    expect(component.loading).toBeFalse();
  }));

  // ── LG-07 : succès → token stocké dans localStorage ─────────────────────

  it('LG-07 : stocke le token JWT dans localStorage après une connexion réussie', fakeAsync(() => {
    spyOn(router, 'navigate'); // empêche la navigation lazy-load en test
    component.form.setValue({ email: 'ama@test.ci', password: 'pass1234' });
    component.onSubmit();

    http.expectOne(`${API}/auth/login`).flush(fakeAuthResponse('CLIENT'));
    tick();

    expect(localStorage.getItem('kartier_token')).toBe('tok_CLIENT');

    const stored = JSON.parse(localStorage.getItem('kartier_user')!);
    expect(stored.role).toBe('CLIENT');
    expect(stored.email).toBe('ama@test.ci');
  }));

  // ── LG-08 (bonus) : erreur non-401 → message générique ──────────────────

  it('LG-08 : affiche "Une erreur est survenue" pour une erreur 500', fakeAsync(() => {
    component.form.setValue({ email: 'ama@test.ci', password: 'pass' });
    component.onSubmit();

    http.expectOne(`${API}/auth/login`).flush(
      { message: 'Internal Server Error' },
      { status: 500, statusText: 'Server Error' },
    );
    tick();

    expect(snackBarSpy.open).toHaveBeenCalledWith(
      'Une erreur est survenue',
      'Fermer',
      jasmine.any(Object),
    );
  }));
});

/**
 * Page témoin du thème (issue #2) : la connexion consomme les jetons du design system, son rendu suit donc
 * l'attribut posé par ThemeService. Les valeurs claires sont celles d'origine (rendu clair inchangé).
 */
describe('LoginComponent — thème', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let rendu: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent, NoopAnimationsModule],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  it('propose la bascule de thème sur la page de connexion', () => {
    expect(rendu.querySelector('app-theme-toggle button[aria-label="Thème sombre"]')).not.toBeNull();
  });

  it('thème clair : panneau du formulaire, titre et lien gardent leurs couleurs d’origine', () => {
    appliquerThemeDeTest(false);
    expect(couleurDe(rendu, '.lp__form-panel', 'backgroundColor')).toBe('rgb(253, 250, 247)');
    expect(couleurDe(rendu, '.lp__form-title', 'color')).toBe('rgb(13, 13, 26)');
    expect(couleurDe(rendu, '.lp__form-sub', 'color')).toBe('rgb(107, 66, 38)');
    expect(couleurDe(rendu, '.lp__register-link', 'color')).toBe('rgb(224, 123, 57)');
    expect(couleurDe(rendu, '.lp__brand', 'backgroundColor')).toBe('rgb(13, 13, 26)');
  });

  it('thème sombre : fond sombre, texte clair, accent cyan', () => {
    appliquerThemeDeTest(true);
    expect(couleurDe(rendu, '.lp__form-panel', 'backgroundColor')).toBe('rgb(14, 14, 20)');
    expect(couleurDe(rendu, '.lp__form-title', 'color')).toBe('rgb(240, 240, 255)');
    expect(couleurDe(rendu, '.lp__form-sub', 'color')).toBe('rgb(176, 176, 204)');
    expect(couleurDe(rendu, '.lp__register-link', 'color')).toBe('rgb(0, 212, 255)');
  });

  it('thème sombre : le bouton principal garde un texte lisible sur le cyan', () => {
    appliquerThemeDeTest(true);
    expect(couleurDe(rendu, '.lp__btn-submit', 'color')).toBe('rgb(10, 10, 15)');
  });
});
