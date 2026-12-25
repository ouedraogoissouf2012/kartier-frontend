import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ThemeToggleComponent } from './theme-toggle.component';
import { ThemeService } from './theme.service';
import { PREFERENCE_COULEUR_SYSTEME } from './preference-couleur-systeme';
import { PreferenceCouleurFactice } from './testing/preference-couleur-factice';

describe('ThemeToggleComponent', () => {
  let fixture: ComponentFixture<ThemeToggleComponent>;
  let systeme: PreferenceCouleurFactice;
  let bouton: HTMLButtonElement;

  beforeEach(() => {
    localStorage.removeItem('theme');
    document.documentElement.removeAttribute('data-theme');
    systeme = new PreferenceCouleurFactice(false);
    TestBed.configureTestingModule({
      imports: [ThemeToggleComponent],
      providers: [{ provide: PREFERENCE_COULEUR_SYSTEME, useValue: systeme }],
    });
    TestBed.inject(ThemeService).init();
    fixture = TestBed.createComponent(ThemeToggleComponent);
    fixture.detectChanges();
    bouton = fixture.nativeElement.querySelector('button');
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    localStorage.removeItem('theme');
    document.documentElement.removeAttribute('data-theme');
  });

  const icone = (): string => (fixture.nativeElement.querySelector('mat-icon') as HTMLElement).textContent!.trim();

  it('est un vrai bouton, utilisable au clavier, qui ne soumet pas un formulaire englobant', () => {
    expect(bouton).not.toBeNull();
    expect(bouton.tagName).toBe('BUTTON');
    expect(bouton.type).toBe('button');
  });

  it('porte un nom accessible stable et indique l’état par aria-pressed', () => {
    expect(bouton.getAttribute('aria-label')).toBe('Thème sombre');
    expect(bouton.getAttribute('aria-pressed')).toBe('false');
    expect(bouton.title).toBe('Passer au thème sombre');
    expect(icone()).toBe('dark_mode');
  });

  it("masque l'icône aux technologies d'assistance (le nom suffit)", () => {
    expect(fixture.nativeElement.querySelector('mat-icon').getAttribute('aria-hidden')).toBe('true');
  });

  it('un clic active le thème sombre sur <html> et met le bouton à jour', () => {
    bouton.click();
    fixture.detectChanges();

    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(bouton.getAttribute('aria-pressed')).toBe('true');
    expect(bouton.title).toBe('Passer au thème clair');
    expect(icone()).toBe('light_mode');
  });

  it('un second clic revient au thème clair, et le choix est mémorisé', () => {
    bouton.click();
    bouton.click();
    fixture.detectChanges();

    expect(document.documentElement.getAttribute('data-theme')).toBeNull();
    expect(bouton.getAttribute('aria-pressed')).toBe('false');
    expect(localStorage.getItem('theme')).toBe('light');
  });

  it('reflète un changement de thème venu du système', () => {
    systeme.changer(true);
    fixture.detectChanges();

    expect(bouton.getAttribute('aria-pressed')).toBe('true');
    expect(icone()).toBe('light_mode');
  });
});
