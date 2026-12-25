import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ClientDashboardComponent } from './client-dashboard.component';
import { appliquerThemeDeTest, couleurDe } from '../../../../core/theme/testing/theme-de-test';

/** Shell client : bascule de thème accessible et couleurs qui suivent le thème (issue #2). */
describe('ClientDashboardComponent — thème', () => {
  let fixture: ComponentFixture<ClientDashboardComponent>;
  let rendu: HTMLElement;

  beforeEach(() => {
    localStorage.setItem('kartier_user', JSON.stringify({ id: 'u1', nom: 'Awa', role: 'CLIENT' }));
    TestBed.configureTestingModule({
      imports: [ClientDashboardComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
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
  });

  it('le contenu principal suit le thème : fond de page clair, puis sombre', () => {
    appliquerThemeDeTest(false);
    expect(couleurDe(rendu, '.cd-main', 'backgroundColor')).toBe('rgb(247, 244, 240)');
    appliquerThemeDeTest(true);
    expect(couleurDe(rendu, '.cd-main', 'backgroundColor')).toBe('rgb(10, 10, 15)');
  });

  it('la barre latérale reste sombre en clair et devient du verre en sombre', () => {
    appliquerThemeDeTest(false);
    expect(couleurDe(rendu, '.cd-sidebar', 'backgroundColor')).toBe('rgb(13, 13, 26)');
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
});
