import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { DashboardComponent } from './dashboard.component';
import { appliquerThemeDeTest, couleurDe } from '../../../../core/theme/testing/theme-de-test';

/** Shell administrateur : bascule de thème accessible et couleurs qui suivent le thème (issue #2). */
describe('DashboardComponent — thème', () => {
  let fixture: ComponentFixture<DashboardComponent>;
  let rendu: HTMLElement;

  beforeEach(() => {
    localStorage.setItem('kartier_user', JSON.stringify({ id: 'u1', nom: 'Awa', role: 'ADMIN' }));
    TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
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

  it("l'avatar de marque suit la couleur primaire du thème", () => {
    appliquerThemeDeTest(false);
    expect(getComputedStyle(rendu.querySelector('.ad-brand-icon')!).backgroundImage).toContain('rgb(224, 123, 57)');
    appliquerThemeDeTest(true);
    expect(getComputedStyle(rendu.querySelector('.ad-brand-icon')!).backgroundImage).toContain('rgb(0, 212, 255)');
  });
});
