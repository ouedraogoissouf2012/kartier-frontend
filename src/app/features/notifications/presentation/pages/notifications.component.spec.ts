import { ComponentFixture, TestBed, fakeAsync, tick, flush } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NotificationsComponent } from './notifications.component';
import { environment } from '../../../../../environments/environment';

const API = environment.apiUrl;

const makeNotif = (overrides: Partial<{ id: string; lue: boolean; createdAt: string }> = {}) => ({
  id: overrides.id ?? 'n1',
  titre: 'Demande acceptée',
  message: 'Votre demande de plomberie a été acceptée.',
  lue: overrides.lue ?? false,
  createdAt: overrides.createdAt ?? new Date().toISOString(),
});

describe('NotificationsComponent', () => {
  let fixture: ComponentFixture<NotificationsComponent>;
  let component: NotificationsComponent;
  let http: HttpTestingController;
  let snackBarSpy: jasmine.SpyObj<MatSnackBar>;

  beforeEach(async () => {
    snackBarSpy = jasmine.createSpyObj('MatSnackBar', ['open']);

    await TestBed.configureTestingModule({
      imports: [NotificationsComponent, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    })
    // overrideComponent cible l'injector du composant lui-même,
    // ce qui prend le dessus sur le MatSnackBarModule importé.
    .overrideComponent(NotificationsComponent, {
      add: { providers: [{ provide: MatSnackBar, useValue: snackBarSpy }] },
    })
    .compileComponents();

    fixture   = TestBed.createComponent(NotificationsComponent);
    component = fixture.componentInstance;
    http      = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  // ── NT-01 : backend retourne [] → état vide ──────────────────────────────

  it('NT-01 : affiche l\'état vide quand le backend retourne []', () => {
    fixture.detectChanges();
    http.expectOne(`${API}/notifications`).flush([]);
    fixture.detectChanges();

    const emptyTitle: HTMLElement = fixture.nativeElement.querySelector('.nt__empty-title');
    expect(emptyTitle).toBeTruthy();
    expect(emptyTitle.textContent).toContain('Aucune notification');
    expect(component.notifications.length).toBe(0);
  });

  // ── NT-02 : notification non-lue → carte avec classe --unread ───────────

  it('NT-02 : rend la classe nt__item--unread pour une notification non-lue', () => {
    fixture.detectChanges();
    http.expectOne(`${API}/notifications`).flush([makeNotif({ lue: false })]);
    fixture.detectChanges();

    const card: HTMLElement = fixture.nativeElement.querySelector('.nt__item--unread');
    expect(card).toBeTruthy();
  });

  // ── NT-03 : 2 non-lues → badge et bouton "Tout marquer" visibles ─────────

  it('NT-03 : affiche le badge nonLues et le bouton "Tout marquer" si nonLues > 0', () => {
    fixture.detectChanges();
    http.expectOne(`${API}/notifications`).flush([
      makeNotif({ id: 'n1', lue: false }),
      makeNotif({ id: 'n2', lue: false }),
      makeNotif({ id: 'n3', lue: true }),
    ]);
    fixture.detectChanges();

    expect(component.nonLues).toBe(2);
    const badge: HTMLElement = fixture.nativeElement.querySelector('.nt__badge');
    expect(badge?.textContent).toContain('2 non lue(s)');

    const btn: HTMLElement = fixture.nativeElement.querySelector('.nt__btn-read-all');
    expect(btn).toBeTruthy();
  });

  // ── NT-04 : toutes lues → bouton "Tout marquer" absent ──────────────────

  it('NT-04 : cache le bouton "Tout marquer" quand toutes les notifications sont lues', () => {
    fixture.detectChanges();
    http.expectOne(`${API}/notifications`).flush([
      makeNotif({ id: 'n1', lue: true }),
      makeNotif({ id: 'n2', lue: true }),
    ]);
    fixture.detectChanges();

    expect(component.nonLues).toBe(0);
    const btn = fixture.nativeElement.querySelector('.nt__btn-read-all');
    expect(btn).toBeNull();
  });

  // ── NT-05 : clic sur carte non-lue → PUT + nonLues décrémenté ───────────

  it('NT-05 : marquerLue envoie PUT et décrémente nonLues de 1', fakeAsync(() => {
    fixture.detectChanges();
    http.expectOne(`${API}/notifications`).flush([
      makeNotif({ id: 'n1', lue: false }),
      makeNotif({ id: 'n2', lue: false }),
    ]);
    fixture.detectChanges();

    expect(component.nonLues).toBe(2);

    component.marquerLue(component.notifications[0]);
    tick();

    http.expectOne(`${API}/notifications/n1/lire`).flush({});
    tick();

    expect(component.notifications[0].lue).toBeTrue();
    expect(component.nonLues).toBe(1);
  }));

  // ── NT-06 : lireTout → PUT toutes + nonLues = 0 + snackbar ─────────────

  it('NT-06 : lireTout marque toutes les notifications comme lues et affiche le snackbar', fakeAsync(() => {
    fixture.detectChanges();
    http.expectOne(`${API}/notifications`).flush([
      makeNotif({ id: 'n1', lue: false }),
      makeNotif({ id: 'n2', lue: false }),
    ]);
    fixture.detectChanges();

    component.lireTout();
    tick();

    http.expectOne(`${API}/notifications/lire-toutes`).flush({});
    tick();

    expect(component.nonLues).toBe(0);
    expect(component.notifications.every(n => n.lue)).toBeTrue();
    expect(snackBarSpy.open).toHaveBeenCalledWith(
      'Toutes les notifications sont marquées comme lues',
      'OK',
      jasmine.any(Object),
    );
    flush(); // draine les timers internes de Material (overlay)
  }));

  // ── NT-07 à NT-10 : formatDate (méthode pure) ────────────────────────────

  it('NT-07 : formatDate retourne "à l\'instant" pour une date récente (< 60 s)', () => {
    const recent = new Date(Date.now() - 20_000).toISOString();
    expect(component.formatDate(recent)).toBe("à l'instant");
  });

  it('NT-08 : formatDate retourne "il y a 45 min" pour une date à -45 min', () => {
    const d = new Date(Date.now() - 45 * 60_000).toISOString();
    expect(component.formatDate(d)).toBe('il y a 45 min');
  });

  it('NT-09 : formatDate retourne "il y a 3 h" pour une date à -3 heures', () => {
    const d = new Date(Date.now() - 3 * 3_600_000).toISOString();
    expect(component.formatDate(d)).toBe('il y a 3 h');
  });

  it('NT-10 : formatDate retourne "il y a 5 j" pour une date à -5 jours', () => {
    const d = new Date(Date.now() - 5 * 86_400_000).toISOString();
    expect(component.formatDate(d)).toBe('il y a 5 j');
  });

  // ── NT-11 : erreur HTTP → pas de crash, loading = false ─────────────────

  it('NT-11 : gère une erreur HTTP 500 sans crash', () => {
    fixture.detectChanges();
    http.expectOne(`${API}/notifications`).error(new ProgressEvent('error'));
    fixture.detectChanges();

    expect(component.loading).toBeFalse();
    expect(component.notifications.length).toBe(0);
    // Aucune exception levée
    expect(component).toBeTruthy();
  });

  // ── marquerLue no-op si déjà lue ─────────────────────────────────────────

  it('marquerLue ne fait aucun appel HTTP si la notification est déjà lue', fakeAsync(() => {
    fixture.detectChanges();
    http.expectOne(`${API}/notifications`).flush([makeNotif({ lue: true })]);
    fixture.detectChanges();

    component.marquerLue(component.notifications[0]);
    tick();

    // Aucune requête PUT attendue → verify() le confirmera dans afterEach
    expect(component.nonLues).toBe(0);
  }));
});
