import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ClientDashboardComponent } from './client-dashboard.component';
import { decrirePastilleDeCoque, doublesNotifications } from '../../../notifications/testing/pastille-de-coque';
import { Rgba, composer, couleurCalculee, ratioContraste } from '../../../../core/theme/testing/contraste';
import { appliquerThemeDeTest, couleurDe } from '../../../../core/theme/testing/theme-de-test';

/** Shell client : bascule de thème, barre latérale blanche et épurée en clair (#4), verre en sombre (#2). */
describe('ClientDashboardComponent — thème', () => {
  let fixture: ComponentFixture<ClientDashboardComponent>;
  let rendu: HTMLElement;

  beforeEach(() => {
    localStorage.setItem('kartier_user', JSON.stringify({ id: 'u1', nom: 'Awa', role: 'CLIENT' }));
    TestBed.configureTestingModule({
      imports: [ClientDashboardComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), ...doublesNotifications()],
    });
    fixture = TestBed.createComponent(ClientDashboardComponent);
    fixture.detectChanges();
    rendu = fixture.nativeElement;
  });

  afterEach(() => {
    appliquerThemeDeTest(false);
    localStorage.removeItem('kartier_user');
  });

  it('propose la bascule de thème dans le pied de la barre latérale, à côté de la déconnexion', () => {
    const pied = rendu.querySelector('.cd-footer');
    expect(pied?.querySelector('app-theme-toggle button[aria-label="Thème sombre"]')).not.toBeNull();
    expect(pied?.querySelector('button[aria-label="Déconnexion"]')).not.toBeNull();
  });

  it('le contenu principal suit le thème : fond de page clair, puis sombre', () => {
    appliquerThemeDeTest(false);
    expect(couleurDe(rendu, '.cd-main', 'backgroundColor')).toBe('rgb(247, 244, 240)');
    appliquerThemeDeTest(true);
    expect(couleurDe(rendu, '.cd-main', 'backgroundColor')).toBe('rgb(10, 10, 15)');
  });

  it('la barre latérale est blanche et bordée en clair, et devient du verre en sombre', () => {
    appliquerThemeDeTest(false);
    expect(couleurDe(rendu, '.cd-sidebar', 'backgroundColor')).toBe('rgb(255, 255, 255)');
    const barre = getComputedStyle(rendu.querySelector('.cd-sidebar')!);
    const bordure = barre.borderRightStyle === 'solid' ? barre.borderRightColor : barre.borderBottomColor;
    expect(bordure).toBe('rgb(237, 232, 224)');
    appliquerThemeDeTest(true);
    expect(couleurDe(rendu, '.cd-sidebar', 'backgroundColor')).toBe('rgba(255, 255, 255, 0.04)');
    expect(getComputedStyle(rendu.querySelector('.cd-sidebar')!).backdropFilter).toBe('blur(20px)');
  });

  it("l'avatar de marque suit la couleur primaire du thème", () => {
    appliquerThemeDeTest(false);
    expect(getComputedStyle(rendu.querySelector('.cd-brand-icon')!).backgroundImage).toContain('rgb(224, 123, 57)');
    appliquerThemeDeTest(true);
    expect(getComputedStyle(rendu.querySelector('.cd-brand-icon')!).backgroundImage).toContain('rgb(0, 212, 255)');
  });

  for (const sombre of [false, true]) {
    it(`garde les textes de la barre lisibles (AA) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      const lire = (c: string): Rgba => couleurCalculee(c);
      const barre = composer(lire(getComputedStyle(rendu.querySelector('.cd-sidebar')!).backgroundColor), lire('var(--k-canvas)'));
      for (const selecteur of ['.cd-brand-name', '.cd-brand-role', '.cd-nav-label', '.cd-nav-item', '.cd-user-name', '.cd-user-badge']) {
        const element = rendu.querySelector<HTMLElement>(selecteur)!;
        element.style.transition = 'none';
        const fond = composer(lire(getComputedStyle(element).backgroundColor), barre);
        const ratio = ratioContraste(lire(getComputedStyle(element).color), fond);
        expect(ratio).withContext(`${selecteur} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
      }
    });

    it(`garde l'élément de menu actif lisible (AA) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      const lien = rendu.querySelector<HTMLElement>('.cd-nav-item')!;
      lien.classList.add('cd-nav-item--active');
      lien.style.transition = 'none';
      const lire = (c: string): Rgba => couleurCalculee(c);
      const barre = composer(lire(getComputedStyle(rendu.querySelector('.cd-sidebar')!).backgroundColor), lire('var(--k-canvas)'));
      const fond = composer(lire(getComputedStyle(lien).backgroundColor), barre);
      expect(lire(getComputedStyle(lien).color)).toEqual(lire('var(--k-on-primary-tint-2)'));
      expect(ratioContraste(lire(getComputedStyle(lien).color), fond)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('les icônes de la barre (thème, déconnexion) restent visibles (contraste non textuel ≥ 3:1) en clair', () => {
    appliquerThemeDeTest(false);
    const lire = (c: string): Rgba => couleurCalculee(c);
    const blanc = lire('var(--k-nav-bg)');
    for (const selecteur of ['.cd-logout', '.cd-theme']) {
      const element = rendu.querySelector<HTMLElement>(selecteur)!;
      element.style.transition = 'none';
      expect(ratioContraste(lire(getComputedStyle(element).color), blanc)).withContext(selecteur).toBeGreaterThanOrEqual(3);
    }
  });
});

decrirePastilleDeCoque('Coque client', ClientDashboardComponent, 'CLIENT', '/client/notifications');
