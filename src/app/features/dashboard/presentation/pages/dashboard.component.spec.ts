import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { DashboardComponent } from './dashboard.component';
import { decrirePastilleDeCoque, doublesNotifications } from '../../../notifications/testing/pastille-de-coque';
import { appliquerThemeDeTest, couleurDe } from '../../../../core/theme/testing/theme-de-test';

/** Shell administrateur : bascule de thème accessible et couleurs qui suivent le thème (issue #2). */
describe('DashboardComponent — thème', () => {
  let fixture: ComponentFixture<DashboardComponent>;
  let rendu: HTMLElement;

  beforeEach(() => {
    localStorage.setItem('kartier_user', JSON.stringify({ id: 'u1', nom: 'Awa', role: 'ADMIN' }));
    TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), ...doublesNotifications()],
    });
    fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    rendu = fixture.nativeElement;
  });

  afterEach(() => {
    appliquerThemeDeTest(false);
    localStorage.removeItem('kartier_user');
  });

  it('propose la bascule de thème dans le pied de la barre latérale, à côté de la déconnexion', () => {
    const pied = rendu.querySelector('.ad-footer');
    expect(pied?.querySelector('app-theme-toggle button[aria-label="Thème sombre"]')).not.toBeNull();
  });

  it('le contenu principal suit le thème : fond de page clair, puis sombre', () => {
    appliquerThemeDeTest(false);
    expect(couleurDe(rendu, '.ad-main', 'backgroundColor')).toBe('rgb(247, 244, 240)');
    appliquerThemeDeTest(true);
    expect(couleurDe(rendu, '.ad-main', 'backgroundColor')).toBe('rgb(10, 10, 15)');
  });

  it('la barre latérale reste sombre en clair et devient du verre en sombre', () => {
    appliquerThemeDeTest(false);
    expect(couleurDe(rendu, '.ad-sidebar', 'backgroundColor')).toBe('rgb(13, 13, 26)');
    appliquerThemeDeTest(true);
    expect(couleurDe(rendu, '.ad-sidebar', 'backgroundColor')).toBe('rgba(255, 255, 255, 0.04)');
    expect(getComputedStyle(rendu.querySelector('.ad-sidebar')!).backdropFilter).toBe('blur(20px)');
  });

  it('nomme le bouton de déconnexion pour les lecteurs d’écran', () => {
    expect(rendu.querySelector('.ad-footer button[aria-label="Déconnexion"]')).not.toBeNull();
  });

  it('mène à la carte des demandes (#11), juste après le tableau de bord', () => {
    const liens = Array.from(rendu.querySelectorAll<HTMLAnchorElement>('.ad-nav a.ad-nav-item'));
    expect(liens.slice(0, 2).map((a) => [a.getAttribute('href'), a.querySelector('span')?.textContent])).toEqual([
      ['/dashboard/home', 'Tableau de bord'],
      ['/dashboard/heatmap', 'Carte des demandes'],
    ]);
  });

  it('mène à la rétention des inscrits (#13), juste après la carte des demandes', () => {
    const liens = Array.from(rendu.querySelectorAll<HTMLAnchorElement>('.ad-nav a.ad-nav-item'));
    expect([liens[2].getAttribute('href'), liens[2].querySelector('span')?.textContent]).toEqual(['/dashboard/cohortes', 'Rétention']);
    expect(liens[2].querySelector('mat-icon')?.getAttribute('aria-hidden')).withContext('icône décorative').toBe('true');
  });

  /** La fenêtre de Karma est étroite : selon sa largeur réelle, c'est la disposition téléphone ou bureau qui s'applique. */
  const telephone = (): boolean => matchMedia('(max-width: 767px)').matches;

  it('donne au contenu une marge intérieure, comme les pages des autres espaces (#31)', () => {
    const marge = getComputedStyle(rendu.querySelector('.ad-main')!);
    const [verticale, horizontale] = telephone() ? ['20px', '16px'] : ['32px', '40px'];
    expect([marge.paddingTop, marge.paddingBottom]).toEqual([verticale, verticale]);
    expect([marge.paddingLeft, marge.paddingRight]).toEqual([horizontale, horizontale]);
  });

  it('demande aux pages partagées (notifications) de ne pas ajouter leur marge à la sienne (--marge-page: 0)', () => {
    expect(getComputedStyle(rendu.querySelector('.ad-main')!).getPropertyValue('--marge-page').trim()).toBe('0px');
  });

  it('devient sur téléphone une barre du haut avec un menu horizontal défilant (barre latérale sinon)', () => {
    const coque = getComputedStyle(rendu.querySelector('.ad-shell')!);
    const menu = getComputedStyle(rendu.querySelector('.ad-nav')!);
    if (telephone()) {
      expect(coque.flexDirection).toBe('column');
      expect(menu.flexDirection).toBe('row');
      expect(menu.overflowX).toBe('auto');
      expect(getComputedStyle(rendu.querySelector('.ad-user')!).display).toBe('none');
      expect(getComputedStyle(rendu.querySelector('.ad-nav-label')!).display).toBe('none');
    } else {
      expect(coque.flexDirection).toBe('row');
      expect(menu.flexDirection).toBe('column');
      expect(getComputedStyle(rendu.querySelector('.ad-sidebar')!).width).toBe('264px');
    }
  });

  it("l'avatar de marque suit la couleur primaire du thème", () => {
    appliquerThemeDeTest(false);
    expect(getComputedStyle(rendu.querySelector('.ad-brand-icon')!).backgroundImage).toContain('rgb(224, 123, 57)');
    appliquerThemeDeTest(true);
    expect(getComputedStyle(rendu.querySelector('.ad-brand-icon')!).backgroundImage).toContain('rgb(0, 212, 255)');
  });
});

decrirePastilleDeCoque('Coque administrateur', DashboardComponent, 'ADMIN', '/dashboard/notifications');
