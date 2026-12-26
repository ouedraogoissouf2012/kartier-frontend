import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { environment } from '../../../../../environments/environment';
import { routes } from '../../../../core/config/app.routes';

const API = environment.apiUrl;

/** Une notification telle que le backend la sérialise. */
const brute = (id: string, lue: boolean, createdAt = '2026-12-26T08:30:00'): object => ({
  id, titre: `Titre ${id}`, message: `Message ${id}`, lue, createdAt,
});

/**
 * La page et la pastille avec les VRAIES routes de l'application (gardes, ports liés par la route, coque) et l'API
 * simulée au niveau HTTP. Prouve la composition : le compteur fourni par la coque est bien celui que la page fait relire
 * (aucun fournisseur racine ne pourrait le remplacer), les ports viennent de la route, et aucun marquage individuel
 * (`PUT /notifications/{id}/lire`, inexistant) n'est jamais appelé.
 */
describe('Centre de notifications dans les vraies routes', () => {
  let http: HttpTestingController;
  let harnais: RouterTestingHarness;
  let snackBar: jasmine.SpyObj<MatSnackBar>;

  async function ouvrir(role: 'CLIENT' | 'PRESTATAIRE' | 'ADMIN', url: string): Promise<void> {
    localStorage.setItem('kartier_token', 'jeton-de-test');
    localStorage.setItem('kartier_user', JSON.stringify({ id: 'u1', nom: 'Awa', role }));
    snackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: MatSnackBar, useValue: snackBar },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harnais = await RouterTestingHarness.create();
    await harnais.navigateByUrl(url);
  }

  afterEach(() => {
    http.verify();
    localStorage.removeItem('kartier_token');
    localStorage.removeItem('kartier_user');
  });

  const compteur = (): TestRequest => http.expectOne({ method: 'GET', url: `${API}/notifications/count` });
  const boite = (): TestRequest => http.expectOne({ method: 'GET', url: `${API}/notifications` });
  const rendu = (): HTMLElement => harnais.routeNativeElement!;
  const lienNotifications = (): HTMLAnchorElement =>
    Array.from(rendu().querySelectorAll<HTMLAnchorElement>('nav a')).find((a) => a.getAttribute('href')?.endsWith('/notifications'))!;
  /** Nom du lien tel qu'un lecteur d'écran le lit : sans les nœuds cachés (ligature de l'icône, chiffre de la pastille). */
  const nomLu = (element: Element): string => {
    const copie = element.cloneNode(true) as Element;
    copie.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    return (copie.textContent ?? '').replace(/\s+/g, ' ').trim();
  };

  it('espace client : pastille de la coque, boîte de la page, puis « Tout marquer comme lu » qui relit les deux', async () => {
    await ouvrir('CLIENT', '/client/notifications');
    compteur().flush({ nonLues: 2 });
    boite().flush([brute('a', false), brute('b', false), brute('c', true)]);
    harnais.detectChanges();
    // La page a fait relire la pastille (même vérité des deux côtés) : c'est le compteur de la coque qui répond.
    compteur().flush({ nonLues: 2 });
    harnais.detectChanges();

    expect(lienNotifications().querySelector('.pnl__chiffre')?.textContent?.trim()).toBe('2');
    expect(nomLu(lienNotifications())).toBe('Notifications, 2 non lues');
    expect(rendu().querySelectorAll('app-carte-notification').length).toBe(3);

    Array.from(rendu().querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.includes('Tout marquer comme lu'))!.click();
    harnais.detectChanges();
    const marquage = http.expectOne({ method: 'PUT', url: `${API}/notifications/lire-toutes` });
    marquage.flush(null, { status: 204, statusText: 'No Content' });
    harnais.detectChanges();

    compteur().flush({ nonLues: 0 });
    boite().flush([brute('a', true), brute('b', true), brute('c', true)]);
    harnais.detectChanges();
    compteur().flush({ nonLues: 0 });
    harnais.detectChanges();

    expect(lienNotifications().querySelector('.pnl__chiffre')).toBeNull();
    expect(nomLu(lienNotifications())).toBe('Notifications');
    expect(rendu().querySelector('.cn--non-lue')).toBeNull();
    expect(snackBar.open).toHaveBeenCalledWith('Toutes les notifications sont marquées comme lues.', 'OK', jasmine.any(Object));
    expect(http.match((r) => /\/notifications\/[^/]+\/lire$/.test(r.url))).toEqual([]);
  });

  it('espace prestataire : pastille plafonnée à 99+ à l’écran, nombre exact pour les lecteurs d’écran', async () => {
    await ouvrir('PRESTATAIRE', '/prestataire/notifications');
    compteur().flush({ nonLues: 120 });
    boite().flush([brute('a', false)]);
    harnais.detectChanges();
    compteur().flush({ nonLues: 120 });
    harnais.detectChanges();
    expect(lienNotifications().querySelector('.pnl__chiffre')?.textContent?.trim()).toBe('99+');
    expect(nomLu(lienNotifications())).toBe('Notifications, 120 non lues');
    expect(rendu().querySelector('.bnl__nombre')?.textContent?.trim()).withContext('la page dit ce qu’elle montre').toBe('1 non lue');
  });

  it('espace administration : lien et page des notifications, boîte vide qui parle des litiges', async () => {
    await ouvrir('ADMIN', '/dashboard/notifications');
    compteur().flush({ nonLues: 0 });
    boite().flush([]);
    harnais.detectChanges();
    compteur().flush({ nonLues: 0 });
    harnais.detectChanges();

    expect(lienNotifications()).withContext('lien « Notifications » dans le menu de l’administration').toBeDefined();
    expect(lienNotifications().classList).toContain('ad-nav-item--active');
    expect(rendu().querySelector('.nt__vide-texte')?.textContent?.trim()).toBe(
      'Vous serez prévenu ici des litiges à concilier ou à trancher.',
    );
  });
});
