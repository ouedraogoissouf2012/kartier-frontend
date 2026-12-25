import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ExplorerComponent } from './explorer.component';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { environment } from '../../../../../environments/environment';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { appliquerThemeDeTest, couleurDe } from '../../../../core/theme/testing/theme-de-test';

describe('ExplorerComponent', () => {
  let fixture: ComponentFixture<ExplorerComponent>;
  let component: ExplorerComponent;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExplorerComponent, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ExplorerComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  // ── Création ──────────────────────────────────────────────────────────────

  it('devrait créer le composant', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);
    expect(component).toBeTruthy();
  });

  // ── Données ───────────────────────────────────────────────────────────────

  it('devrait charger les données du backend quand elles sont disponibles', () => {
    fixture.detectChanges();
    const mockData = [
      { categorie: 'Plomberie', titre: 'Test', description: 'Desc', tarif: 5000, prestataireNom: 'Ama' }
    ];
    httpMock.expectOne(`${environment.apiUrl}/services`).flush(mockData);

    expect(component.filteredServices.length).toBe(1);
    expect(component.filteredServices[0].titre).toBe('Test');
    expect(component['loading']).toBeFalse();
  });

  it('devrait afficher les données mock si le backend retourne un tableau vide', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);

    expect(component.filteredServices.length).toBe(6);
    expect(component['loading']).toBeFalse();
  });

  it('devrait afficher les données mock en cas d\'erreur backend', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).error(new ProgressEvent('error'));

    expect(component.filteredServices.length).toBe(6);
    expect(component['loading']).toBeFalse();
  });

  // ── Filtrage par catégorie ────────────────────────────────────────────────

  it('devrait afficher tous les services pour la catégorie "Tous"', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);

    component.activeCategory = 'Tous';
    component.filterServices();
    expect(component.filteredServices.length).toBe(6);
  });

  it('devrait filtrer correctement par catégorie "Plomberie"', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);

    component.activeCategory = 'Plomberie';
    component.filterServices();
    expect(component.filteredServices.every(s => s.categorie === 'Plomberie')).toBeTrue();
    expect(component.filteredServices.length).toBeGreaterThan(0);
  });

  it('devrait retourner un tableau vide pour une catégorie sans service', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);

    component.activeCategory = 'Maçonnerie';
    component.filterServices();
    expect(component.filteredServices.length).toBe(0);
  });

  it('devrait réinitialiser la catégorie à "Tous" et tous les services avec selectCategory', fakeAsync(() => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);

    component.activeCategory = 'Électricité';
    component.filterServices();
    expect(component.filteredServices.length).toBeLessThan(6);

    component.selectCategory('Tous');
    tick(100);
    expect(component.activeCategory).toBe('Tous');
    expect(component.filteredServices.length).toBe(6);
  }));

  // ── Recherche textuelle ───────────────────────────────────────────────────

  it('devrait filtrer par titre via searchTerm', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);

    component.searchTerm = 'robinets';
    component.filterServices();
    expect(component.filteredServices.length).toBeGreaterThan(0);
    expect(component.filteredServices[0].titre.toLowerCase()).toContain('robinets');
  });

  it('devrait filtrer par description via searchTerm', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);

    component.searchTerm = 'certifié';
    component.filterServices();
    expect(component.filteredServices.length).toBeGreaterThan(0);
  });

  it('devrait être insensible à la casse dans la recherche', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);

    component.searchTerm = 'PLOMBERIE';
    component.filterServices();
    const lower = component.filteredServices.length;

    component.searchTerm = 'plomberie';
    component.filterServices();
    expect(component.filteredServices.length).toBe(lower);
  });

  it('devrait combiner filtre catégorie et recherche textuelle', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);

    component.activeCategory = 'Plomberie';
    component.searchTerm = 'robinets';
    component.filterServices();
    expect(component.filteredServices.length).toBeGreaterThan(0);
    expect(component.filteredServices[0].categorie).toBe('Plomberie');
  });

  it('devrait retourner zéro résultat si catégorie et texte incompatibles', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);

    component.activeCategory = 'Électricité';
    component.searchTerm = 'jardinage';
    component.filterServices();
    expect(component.filteredServices.length).toBe(0);
  });

  // ── Couleur avatar ────────────────────────────────────────────────────────

  it('devrait retourner une couleur valide pour avatarColor', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);

    const color = component.avatarColor('Ama Mensah');
    expect(color).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });

  it('devrait retourner la même couleur pour le même nom', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);

    const c1 = component.avatarColor('Fatou');
    const c2 = component.avatarColor('Fatou');
    expect(c1).toBe(c2);
  });

  // ── Catégories ────────────────────────────────────────────────────────────

  it('devrait exposer 8 catégories dont "Tous"', () => {
    expect(component.categories.length).toBe(8);
    expect(component.categories[0].label).toBe('Tous');
  });

  it('devrait démarrer avec la catégorie "Tous" active', () => {
    expect(component.activeCategory).toBe('Tous');
  });

  // ── Scroll nav ────────────────────────────────────────────────────────────

  it('devrait marquer scrolled=true quand window.scrollY > 20', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);

    Object.defineProperty(window, 'scrollY', { value: 50, configurable: true });
    component.onScroll();
    expect(component.scrolled).toBeTrue();
  });

  it('devrait marquer scrolled=false quand window.scrollY <= 20', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);

    Object.defineProperty(window, 'scrollY', { value: 10, configurable: true });
    component.onScroll();
    expect(component.scrolled).toBeFalse();
  });

  // ── Template ──────────────────────────────────────────────────────────────

  it('devrait afficher le pill badge de localisation', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);
    fixture.detectChanges();

    const pill: HTMLElement = fixture.nativeElement.querySelector('.k-hero__pill');
    expect(pill?.textContent).toContain('Abidjan');
  });

  it('devrait afficher "prestataire" dans le hero', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);
    fixture.detectChanges();

    const big: HTMLElement = fixture.nativeElement.querySelector('.k-hero__h1-big');
    expect(big?.textContent?.trim()).toBe('prestataire');
  });

  it('devrait afficher les 8 pills de catégories', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);
    fixture.detectChanges();

    const tabs = fixture.nativeElement.querySelectorAll('.k-tab');
    expect(tabs.length).toBe(8);
  });

  it('devrait afficher 6 cartes de services avec les données mock', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);
    fixture.detectChanges();

    const cards = fixture.nativeElement.querySelectorAll('.k-card');
    expect(cards.length).toBe(6);
  });

  it('devrait avoir un bouton "Demander ce service" par carte', () => {
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/services`).flush([]);
    fixture.detectChanges();

    const btns = fixture.nativeElement.querySelectorAll('.k-btn-card');
    expect(btns.length).toBe(6);
  });
});

/** L'explorer consomme les jetons « vitrine » du design system : son rendu suit le thème (issue #2). */
describe('ExplorerComponent — thème', () => {
  let fixture: ComponentFixture<ExplorerComponent>;
  let rendu: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExplorerComponent, NoopAnimationsModule],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(ExplorerComponent);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne(`${environment.apiUrl}/services`).flush([]);
    fixture.detectChanges();
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  it('propose la bascule de thème dans la barre de navigation, visible aussi sur mobile', () => {
    expect(rendu.querySelector('.k-nav__ctas app-theme-toggle button[aria-label="Thème sombre"]')).not.toBeNull();
  });

  it('thème clair : héros, titres, sections et cartes gardent leurs couleurs d’origine', () => {
    appliquerThemeDeTest(false);
    expect(couleurDe(rendu, '.k-hero', 'backgroundColor')).toBe('rgb(26, 26, 46)');
    expect(couleurDe(rendu, '.k-section__title', 'color')).toBe('rgb(26, 26, 46)');
    expect(couleurDe(rendu, '.k-svc-section', 'backgroundColor')).toBe('rgb(247, 245, 240)');
    expect(couleurDe(rendu, '.k-card', 'backgroundColor')).toBe('rgb(255, 255, 255)');
    expect(couleurDe(rendu, '.k-card__desc', 'color')).toBe('rgb(107, 107, 128)');
  });

  it('thème sombre : fond sombre, titres clairs, cartes en verre', () => {
    appliquerThemeDeTest(true);
    expect(couleurDe(rendu, '.k-hero', 'backgroundColor')).toBe('rgb(10, 10, 15)');
    expect(couleurDe(rendu, '.k-section__title', 'color')).toBe('rgb(240, 240, 255)');
    expect(couleurDe(rendu, '.k-svc-section', 'backgroundColor')).toBe('rgb(16, 16, 24)');
    expect(couleurDe(rendu, '.k-card', 'backgroundColor')).toBe('rgba(255, 255, 255, 0.08)');
    expect(couleurDe(rendu, '.k-card__desc', 'color')).toBe('rgb(160, 160, 184)');
  });

  it('thème sombre : le bouton de carte (fond inversé) garde un texte lisible', () => {
    appliquerThemeDeTest(true);
    expect(couleurDe(rendu, '.k-btn-card', 'backgroundColor')).toBe('rgb(240, 240, 255)');
    expect(couleurDe(rendu, '.k-btn-card', 'color')).toBe('rgb(10, 10, 15)');
  });
});
