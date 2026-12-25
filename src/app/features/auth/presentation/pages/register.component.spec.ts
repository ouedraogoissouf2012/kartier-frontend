import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { RegisterComponent } from './register.component';
import { appliquerThemeDeTest, couleurDe } from '../../../../core/theme/testing/theme-de-test';

/** Inscription : bascule de thème accessible et rendu qui suit le thème (issue #2). */
describe('RegisterComponent — thème', () => {
  let fixture: ComponentFixture<RegisterComponent>;
  let rendu: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegisterComponent, NoopAnimationsModule],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(RegisterComponent);
    fixture.detectChanges();
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  it("propose la bascule de thème dans l'en-tête", () => {
    expect(rendu.querySelector('.rp__header app-theme-toggle button[aria-label="Thème sombre"]')).not.toBeNull();
  });

  it('thème clair : la page reste sur son fond sombre d’origine, accent terracotta', () => {
    appliquerThemeDeTest(false);
    expect(couleurDe(rendu, '.rp', 'backgroundColor')).toBe('rgb(13, 13, 26)');
    expect(couleurDe(rendu, '.rp__login-link', 'color')).toBe('rgb(224, 123, 57)');
  });

  it('thème sombre : fond opaque sombre (lisibilité des textes translucides) et accent cyan', () => {
    appliquerThemeDeTest(true);
    expect(couleurDe(rendu, '.rp', 'backgroundColor')).toBe('rgb(10, 10, 15)');
    expect(couleurDe(rendu, '.rp__login-link', 'color')).toBe('rgb(0, 212, 255)');
  });
});
