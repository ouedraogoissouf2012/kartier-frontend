import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';
import { PREFERENCE_COULEUR_SYSTEME, creerPreferenceCouleurNavigateur } from './preference-couleur-systeme';
import { PreferenceCouleurFactice } from './testing/preference-couleur-factice';

describe('ThemeService', () => {
  let systeme: PreferenceCouleurFactice;

  function creerService(sombreSysteme = false): ThemeService {
    systeme = new PreferenceCouleurFactice(sombreSysteme);
    TestBed.configureTestingModule({
      providers: [{ provide: PREFERENCE_COULEUR_SYSTEME, useValue: systeme }],
    });
    return TestBed.inject(ThemeService);
  }

  const attributTheme = (): string | null => document.documentElement.getAttribute('data-theme');

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  describe('état initial et bascule', () => {
    let service: ThemeService;
    beforeEach(() => (service = creerService()));

    it('devrait être créé', () => {
      expect(service).toBeTruthy();
    });

    it('isDark() retourne false par défaut', () => {
      expect(service.isDark()).toBe(false);
    });

    it('isDark$ émet false par défaut', (done) => {
      service.isDark$.subscribe((v) => {
        expect(v).toBe(false);
        done();
      });
    });

    it('toggleTheme() passe en dark et applique [data-theme=dark]', () => {
      service.toggleTheme();
      expect(service.isDark()).toBe(true);
      expect(attributTheme()).toBe('dark');
    });

    it('toggleTheme() deux fois repasse en light', () => {
      service.toggleTheme();
      service.toggleTheme();
      expect(service.isDark()).toBe(false);
      expect(attributTheme()).toBeNull();
    });

    it('toggleTheme() persiste dark dans localStorage', () => {
      service.toggleTheme();
      expect(localStorage.getItem('theme')).toBe('dark');
    });

    it('toggleTheme() persiste light dans localStorage', () => {
      service.toggleTheme();
      service.toggleTheme();
      expect(localStorage.getItem('theme')).toBe('light');
    });

    it('isDark$ émet les changements, sans doublon', () => {
      const valeurs: boolean[] = [];
      const abonnement = service.isDark$.subscribe((v) => valeurs.push(v));
      service.init(); // système clair : déjà clair, aucune nouvelle émission
      service.toggleTheme();
      service.toggleTheme();
      abonnement.unsubscribe();
      expect(valeurs).toEqual([false, true, false]);
    });
  });

  describe('init() : choix mémorisé', () => {
    it('restaure dark depuis localStorage', () => {
      localStorage.setItem('theme', 'dark');
      const service = creerService();
      service.init();
      expect(service.isDark()).toBe(true);
      expect(attributTheme()).toBe('dark');
    });

    it("un choix clair mémorisé l'emporte sur un système en sombre", () => {
      localStorage.setItem('theme', 'light');
      const service = creerService(true);
      service.init();
      expect(service.isDark()).toBe(false);
      expect(attributTheme()).toBeNull();
    });

    it("un choix sombre mémorisé l'emporte sur un système en clair", () => {
      localStorage.setItem('theme', 'dark');
      const service = creerService(false);
      service.init();
      expect(service.isDark()).toBe(true);
    });

    it('avec un choix mémorisé, les changements du système sont ignorés', () => {
      localStorage.setItem('theme', 'light');
      const service = creerService(false);
      service.init();
      systeme.changer(true);
      expect(service.isDark()).toBe(false);
      expect(systeme.nombreAbonnes).toBe(0);
    });

    it('une valeur mémorisée inconnue est ignorée : le système décide', () => {
      localStorage.setItem('theme', 'bleu');
      const service = creerService(true);
      service.init();
      expect(service.isDark()).toBe(true);
    });
  });

  describe('init() : premier lancement, sans choix mémorisé', () => {
    it('suit un système en clair', () => {
      const service = creerService(false);
      service.init();
      expect(service.isDark()).toBe(false);
      expect(attributTheme()).toBeNull();
    });

    it('suit un système en sombre', () => {
      const service = creerService(true);
      service.init();
      expect(service.isDark()).toBe(true);
      expect(attributTheme()).toBe('dark');
    });

    it("n'enregistre pas la préférence du système comme un choix de l'utilisateur", () => {
      const service = creerService(true);
      service.init();
      expect(localStorage.getItem('theme')).toBeNull();
    });

    it('applique en direct les changements de préférence du système', () => {
      const service = creerService(false);
      service.init();

      systeme.changer(true);
      expect(service.isDark()).toBe(true);
      expect(attributTheme()).toBe('dark');

      systeme.changer(false);
      expect(service.isDark()).toBe(false);
      expect(attributTheme()).toBeNull();
    });

    it('après une bascule explicite, le système ne décide plus et le choix est mémorisé', () => {
      const service = creerService(false);
      service.init();
      service.toggleTheme();

      expect(systeme.nombreAbonnes).toBe(0);
      systeme.changer(false);
      expect(service.isDark()).toBe(true);
      expect(localStorage.getItem('theme')).toBe('dark');
    });

    it("init() appelé deux fois ne s'abonne qu'une fois au système", () => {
      const service = creerService(false);
      service.init();
      service.init();
      expect(systeme.nombreAbonnes).toBe(1);
    });

    it("la destruction de l'application désabonne le service du système", () => {
      const service = creerService(false);
      service.init();
      expect(systeme.nombreAbonnes).toBe(1);

      TestBed.resetTestingModule();

      expect(systeme.nombreAbonnes).toBe(0);
    });
  });

  describe('stockage indisponible (navigation privée, stockage bloqué)', () => {
    it('en lecture : init() suit le système sans lever', () => {
      spyOn(Storage.prototype, 'getItem').and.throwError(new DOMException('bloqué', 'SecurityError'));
      const service = creerService(true);
      expect(() => service.init()).not.toThrow();
      expect(service.isDark()).toBe(true);
    });

    it('en écriture : la bascule fonctionne quand même pour la session', () => {
      spyOn(Storage.prototype, 'setItem').and.throwError(new DOMException('plein', 'QuotaExceededError'));
      const service = creerService(false);
      service.init();
      expect(() => service.toggleTheme()).not.toThrow();
      expect(service.isDark()).toBe(true);
      expect(attributTheme()).toBe('dark');
    });
  });
});

describe('creerPreferenceCouleurNavigateur', () => {
  it('sans matchMedia : pas de préférence sombre et aucun abonnement possible', () => {
    const preference = creerPreferenceCouleurNavigateur({} as Window);
    expect(preference.prefereSombre()).toBe(false);
    expect(() => preference.observer(() => undefined)()).not.toThrow();
  });

  it('sans fenêtre : pas de préférence sombre', () => {
    expect(creerPreferenceCouleurNavigateur(null).prefereSombre()).toBe(false);
  });

  it('interroge et observe la requête prefers-color-scheme: dark, puis se désabonne', () => {
    const ecouteurs = new Set<EventListener>();
    const requete = {
      matches: true,
      addEventListener: (_type: string, e: EventListener) => ecouteurs.add(e),
      removeEventListener: (_type: string, e: EventListener) => ecouteurs.delete(e),
    };
    const matchMedia = jasmine.createSpy('matchMedia').and.returnValue(requete);
    const preference = creerPreferenceCouleurNavigateur({ matchMedia } as unknown as Window);

    expect(matchMedia).toHaveBeenCalledWith('(prefers-color-scheme: dark)');
    expect(preference.prefereSombre()).toBe(true);

    const recu: boolean[] = [];
    const desabonner = preference.observer((sombre) => recu.push(sombre));
    ecouteurs.forEach((e) => e({ matches: false } as unknown as Event));
    expect(recu).toEqual([false]);

    desabonner();
    expect(ecouteurs.size).toBe(0);
  });
});
