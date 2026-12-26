import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Circle } from 'leaflet/dist/leaflet-src.esm.js';
import { FOND_DE_CARTE, FondDeCarte } from '../../../../core/config/fond-de-carte';
import { couleurCalculee, couleurCalculeeTexte, luminance, ratioContraste } from '../../../../core/theme/testing/contraste';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { CENTRE_ABIDJAN } from '../../../../shared/geo/coordonnees';
import { Teinte } from '../../domain/models/densite.model';
import { ZoneCarte } from '../zones-carte';
import { CarteDensiteComponent } from './carte-densite.component';

/** Tuile d'un pixel transparent, servie sans réseau : aucun test ne joint un serveur de tuiles. */
const TUILE_LOCALE = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

function zone(partiel: Partial<ZoneCarte> & { id: string }): ZoneCarte {
  return {
    centre: { latitude: 5.36, longitude: -3.99 },
    rayonKm: 1,
    demandes: 0,
    teinte: 0,
    nom: `${partiel.id} : 0 demande`,
    details: [partiel.id],
    ...partiel,
  };
}

const ZONES: readonly ZoneCarte[] = [
  zone({ id: 'riviera', centre: { latitude: 5.37, longitude: -3.965 }, rayonKm: 1.5, demandes: 0, teinte: 0, nom: 'Riviera : 0 demande' }),
  zone({ id: 'cocody', centre: { latitude: 5.36, longitude: -3.98 }, rayonKm: 1.8, demandes: 2, teinte: 1, nom: 'Cocody : 2 demandes' }),
  zone({
    id: 'angre',
    centre: { latitude: 5.395, longitude: -3.989 },
    rayonKm: 2,
    demandes: 1234,
    teinte: 4,
    nom: 'Angré : 1 234 demandes',
    details: ['Angré, Abidjan', '1 234 demandes', 'Catégorie dominante : Cuisine'],
  }),
];

describe('CarteDensiteComponent', () => {
  let fixture: ComponentFixture<CarteDensiteComponent>;
  let rendu: HTMLElement;

  function creer(fond: FondDeCarte | null = null, zones: readonly ZoneCarte[] = ZONES): void {
    TestBed.configureTestingModule({
      imports: [CarteDensiteComponent],
      providers: [{ provide: FOND_DE_CARTE, useValue: fond }],
    });
    fixture = TestBed.createComponent(CarteDensiteComponent);
    fixture.componentRef.setInput('zones', zones);
    fixture.componentRef.setInput('libelle', 'Carte des demandes par quartier');
    fixture.detectChanges();
    rendu = fixture.nativeElement;
  }

  /** La carte Leaflet de l'instance (état interne lu par le test : centre, zoom, limites). */
  const carte = () => fixture.componentInstance['carte']!;
  const cercles = (): SVGPathElement[] => Array.from(rendu.querySelectorAll<SVGPathElement>('path.cd__zone'));
  const reperes = (): HTMLElement[] => Array.from(rendu.querySelectorAll<HTMLElement>('.cd__repere'));
  const repere = (nom: string): HTMLElement => {
    const trouve = reperes().find((r) => r.getAttribute('aria-label') === nom);
    if (trouve === undefined) {
      throw new Error(`Repère « ${nom} » introuvable.`);
    }
    return trouve;
  };
  const infobulle = (): HTMLElement | null => rendu.querySelector('.leaflet-tooltip');

  afterEach(() => appliquerThemeDeTest(false));

  describe('zones', () => {
    beforeEach(() => creer());

    it('dessine une zone circulaire par quartier, de la teinte de sa classe', () => {
      expect(cercles().length).toBe(3);
      const classes = cercles().map((c) => (['0', '1', '2', '3', '4'] as const).find((t) => c.classList.contains(`cd__zone--t${t}`)));
      expect(classes).toEqual(['0', '1', '4']);
    });

    it('donne à chaque zone son vrai rayon (mètres), à son centre', () => {
      const angre = carte().getBounds();
      expect(angre.contains([5.395, -3.989])).toBeTrue();
      const rayons: number[] = [];
      carte().eachLayer((couche) => {
        if (couche instanceof Circle) {
          rayons.push(couche.getRadius());
        }
      });
      expect(rayons).toEqual([1500, 1800, 2000]);
    });

    it('affiche au centre de chaque zone son nombre de demandes (la couleur ne porte jamais seule l’information)', () => {
      expect(reperes().map((r) => r.textContent?.replace(/[  ]/g, ' ').trim())).toEqual(['0', '2', '1 234']);
    });

    it('la couleur d’une zone suit le jeton de densité du thème (clair puis sombre)', () => {
      const [riviera, cocody, angre] = cercles();
      for (const sombre of [false, true]) {
        appliquerThemeDeTest(sombre);
        expect(getComputedStyle(cocody).stroke).withContext(`sombre=${sombre}`).toBe(couleurCalculeeTexte('var(--k-densite-1)'));
        expect(getComputedStyle(angre).stroke).withContext(`sombre=${sombre}`).toBe(couleurCalculeeTexte('var(--k-densite-4)'));
        expect(getComputedStyle(angre).fill).withContext(`sombre=${sombre}`).toBe(couleurCalculeeTexte('var(--k-densite-4)'));
        expect(getComputedStyle(riviera).stroke).withContext(`sombre=${sombre}`).toBe(couleurCalculeeTexte('var(--k-densite-0)'));
      }
    });

    it('une zone sans demande se distingue aussi sans la couleur : contour pointillé, presque sans remplissage', () => {
      const [riviera, cocody] = cercles();
      expect(getComputedStyle(riviera).strokeDasharray).not.toBe('none');
      expect(getComputedStyle(cocody).strokeDasharray).toBe('none');
      expect(Number(getComputedStyle(riviera).fillOpacity)).toBeLessThan(Number(getComputedStyle(cocody).fillOpacity));
    });

    it('le remplissage laisse voir le plan (translucide), le contour est opaque', () => {
      const angre = cercles()[2];
      expect(Number(getComputedStyle(angre).fillOpacity)).toBeGreaterThan(0.2);
      expect(Number(getComputedStyle(angre).fillOpacity)).toBeLessThan(0.7);
      expect(Number(getComputedStyle(angre).strokeOpacity)).toBe(1);
    });
  });

  describe('accessibilité', () => {
    beforeEach(() => creer());

    it('la carte est une région nommée, décrite par son mode d’emploi au clavier et le renvoi au tableau', () => {
      const conteneur = rendu.querySelector<HTMLElement>('.cd__carte')!;
      expect(conteneur.getAttribute('role')).toBe('region');
      expect(conteneur.getAttribute('aria-roledescription')).toBe('carte');
      expect(conteneur.getAttribute('aria-label')).toBe('Carte des demandes par quartier');
      expect(conteneur.tabIndex).toBe(0);
      const description = document.getElementById(conteneur.getAttribute('aria-describedby')!);
      expect(description?.textContent).toContain('flèches');
      expect(description?.textContent).toContain('tableau');
    });

    it('chaque quartier est atteignable au clavier : un bouton nommé par son quartier et ses demandes', () => {
      const angre = repere('Angré : 1 234 demandes');
      expect(angre.tabIndex).toBe(0);
      expect(angre.getAttribute('role')).toBe('button');
      expect(reperes().map((r) => r.getAttribute('aria-label'))).toEqual([
        'Riviera : 0 demande',
        'Cocody : 2 demandes',
        'Angré : 1 234 demandes',
      ]);
    });

    it('le focus d’un repère ouvre l’infobulle de détails (les mêmes que le tableau), la perte du focus la ferme', () => {
      const angre = repere('Angré : 1 234 demandes');
      angre.dispatchEvent(new FocusEvent('focus'));
      const bulle = infobulle();
      expect(bulle).not.toBeNull();
      expect(bulle!.getAttribute('role')).toBe('tooltip');
      expect(Array.from(bulle!.querySelectorAll('.cd__detail')).map((d) => d.textContent)).toEqual([
        'Angré, Abidjan',
        '1 234 demandes',
        'Catégorie dominante : Cuisine',
      ]);
      expect(angre.getAttribute('aria-describedby')).toBe(bulle!.id);

      angre.dispatchEvent(new FocusEvent('blur'));
      expect(infobulle()).toBeNull();
    });

    it('Entrée ou Espace sur un repère ouvre aussi l’infobulle (le bouton agit)', () => {
      for (const touche of ['Enter', ' ']) {
        const cocody = repere('Cocody : 2 demandes');
        cocody.dispatchEvent(new KeyboardEvent('keydown', { key: touche, bubbles: true }));
        expect(infobulle()?.textContent).withContext(JSON.stringify(touche)).toContain('cocody');
        cocody.dispatchEvent(new FocusEvent('blur'));
        expect(infobulle()).toBeNull();
      }
    });

    it('les boutons de zoom sont nommés en français', () => {
      const boutons = Array.from(rendu.querySelectorAll('.leaflet-control-zoom a')).map((a) => a.getAttribute('aria-label'));
      expect(boutons).toEqual(['Zoom avant', 'Zoom arrière']);
    });

    it('la molette ne zoome pas (elle fait défiler la page) ; glisser, pincer, double-cliquer et le clavier, si', () => {
      expect(carte().scrollWheelZoom.enabled()).toBeFalse();
      expect(carte().dragging.enabled()).toBeTrue();
      expect(carte().touchZoom.enabled()).toBeTrue();
      expect(carte().doubleClickZoom.enabled()).toBeTrue();
      expect(carte().keyboard.enabled()).toBeTrue();
    });
  });

  describe('données reçues du serveur', () => {
    it('écrit le nom d’un quartier comme du texte, jamais comme du HTML (infobulle et nom du repère)', () => {
      const piege = '<img src=x onerror="window.__xssCarte=1">';
      creer(null, [zone({ id: 'q', demandes: 1, teinte: 4, nom: `${piege} : 1 demande`, details: [piege, '1 demande'] })]);
      const unique = reperes()[0];
      unique.dispatchEvent(new FocusEvent('focus'));

      expect(rendu.querySelector('.leaflet-pane img')).toBeNull();
      expect(infobulle()!.querySelector('img')).toBeNull();
      expect(infobulle()!.querySelector('.cd__detail')!.textContent).toBe(piege);
      expect(unique.getAttribute('aria-label')).toBe(`${piege} : 1 demande`);
      expect((window as unknown as { __xssCarte?: number }).__xssCarte).toBeUndefined();
    });
  });

  describe('cadrage', () => {
    it('cadre la carte sur toutes les zones, rayons compris, à la première réception', () => {
      creer();
      const limites = carte().getBounds();
      for (const z of ZONES) {
        expect(limites.contains([z.centre.latitude, z.centre.longitude])).withContext(z.id).toBeTrue();
      }
      expect(limites.contains([5.395 + 2 / 111.2, -3.989])).withContext('bord nord de la zone d’Angré').toBeTrue();
    });

    it('ne recadre pas quand les données changent (filtre, période) : la vue choisie par l’administrateur reste', () => {
      creer();
      carte().setView([5.2, -4.1], 13, { animate: false });
      fixture.componentRef.setInput('zones', ZONES.map((z) => ({ ...z, demandes: z.demandes + 1, teinte: 4 as Teinte })));
      fixture.detectChanges();

      expect(carte().getCenter().lat).toBeCloseTo(5.2, 6);
      expect(carte().getCenter().lng).toBeCloseTo(-4.1, 6);
      expect(carte().getZoom()).toBe(13);
    });

    it('redessine les zones à chaque changement, sans doublon', () => {
      creer();
      fixture.componentRef.setInput('zones', ZONES.slice(1));
      fixture.detectChanges();
      expect(cercles().length).toBe(2);
      expect(reperes().length).toBe(2);
    });

    it('sans quartier : centrée sur Abidjan ; puis cadrée sur les zones dès qu’elles arrivent', () => {
      creer(null, []);
      expect(carte().getCenter().lat).toBeCloseTo(CENTRE_ABIDJAN.latitude, 6);
      expect(carte().getCenter().lng).toBeCloseTo(CENTRE_ABIDJAN.longitude, 6);
      expect(cercles().length).toBe(0);

      fixture.componentRef.setInput('zones', ZONES);
      fixture.detectChanges();
      expect(carte().getBounds().contains([5.395, -3.989])).toBeTrue();
      expect(carte().getZoom()).withContext('cadrée sur les zones, pas la ville entière').toBeGreaterThan(11);
    });
  });

  describe('fond de carte', () => {
    it('sans fond configuré : aucune tuile, un fond neutre du thème, et le dit', () => {
      creer(null);
      expect(rendu.querySelector('.leaflet-tile-pane img')).toBeNull();
      expect(rendu.querySelector('.cd__sans-fond')?.textContent).toContain('Fond de carte non configuré');
      expect(getComputedStyle(rendu.querySelector('.cd__carte')!).backgroundColor).toBe(couleurCalculeeTexte('var(--k-carte-fond)'));
      appliquerThemeDeTest(true);
      expect(getComputedStyle(rendu.querySelector('.cd__carte')!).backgroundColor).toBe(couleurCalculeeTexte('var(--k-carte-fond)'));
    });

    it('avec un fond : les tuiles du modèle d’URL, et l’attribution obligatoire, en lien', () => {
      creer({
        urlTuiles: TUILE_LOCALE,
        attribution: { texte: '© contributeurs OpenStreetMap', lien: 'https://www.openstreetmap.org/copyright' },
        zoomMax: 19,
      });
      const tuiles = Array.from(rendu.querySelectorAll<HTMLImageElement>('.leaflet-tile-pane img'));
      expect(tuiles.length).toBeGreaterThan(0);
      expect(tuiles.every((t) => t.getAttribute('src') === TUILE_LOCALE)).toBeTrue();
      const lien = rendu.querySelector<HTMLAnchorElement>('.leaflet-control-attribution a[href="https://www.openstreetmap.org/copyright"]');
      expect(lien?.textContent).toBe('© contributeurs OpenStreetMap');
      expect(lien?.rel).toBe('noopener noreferrer');
      expect(rendu.querySelector('.cd__sans-fond')).toBeNull();
      expect(carte().getMaxZoom()).toBe(19);
    });

    it('le fond de carte est clair en thème clair et sombre en thème sombre', () => {
      creer(null);
      expect(luminance(couleurCalculee('var(--k-carte-fond)'))).toBeGreaterThan(0.8);
      appliquerThemeDeTest(true);
      expect(luminance(couleurCalculee('var(--k-carte-fond)'))).toBeLessThan(0.05);
    });

    for (const sombre of [false, true]) {
      it(`thème ${sombre ? 'sombre' : 'clair'} : contours lisibles sur le fond de carte (zone vide 3:1, teintes 2:1 au moins)`, () => {
        creer(null);
        appliquerThemeDeTest(sombre);
        const fond = couleurCalculee('var(--k-carte-fond)');
        expect(ratioContraste(couleurCalculee('var(--k-densite-0)'), fond)).toBeGreaterThanOrEqual(3);
        for (const teinte of [1, 2, 3, 4]) {
          expect(ratioContraste(couleurCalculee(`var(--k-densite-${teinte})`), fond)).withContext(`teinte ${teinte}`).toBeGreaterThanOrEqual(2);
        }
      });
    }

    it('en thème sombre, seules les tuiles sont assombries (les zones gardent leurs couleurs)', () => {
      creer({ urlTuiles: TUILE_LOCALE, attribution: { texte: 'T', lien: 'https://t.example' }, zoomMax: 18 });
      appliquerThemeDeTest(true);
      expect(getComputedStyle(rendu.querySelector('.leaflet-tile-pane')!).filter).toContain('invert(1)');
      expect(getComputedStyle(rendu.querySelector('.leaflet-overlay-pane')!).filter).toBe('none');
      appliquerThemeDeTest(false);
      expect(getComputedStyle(rendu.querySelector('.leaflet-tile-pane')!).filter).toBe('none');
    });
  });

  it('libère la carte Leaflet à la destruction du composant', () => {
    creer();
    const instance = carte();
    spyOn(instance, 'remove').and.callThrough();
    fixture.destroy();
    expect(instance.remove).toHaveBeenCalledTimes(1);
  });
});
