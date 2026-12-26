import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatSelectHarness } from '@angular/material/select/testing';
import { FOND_DE_CARTE } from '../../../../core/config/fond-de-carte';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { HEATMAP_REPOSITORY } from '../../domain/repositories/analytics.repositories';
import { heatmapAbidjan, heatmapDeTest } from '../../testing/donnees';
import { HeatmapRepositoryFactice } from '../../testing/heatmap-factice';
import { HeatmapComponent } from './heatmap.component';

/** La page dans un cadre de largeur donnée (le contenu de la coque d'administration). */
@Component({
  standalone: true,
  imports: [HeatmapComponent],
  template: `<div class="cadre" [style.width.px]="largeur"><app-heatmap></app-heatmap></div>`,
})
class CadreComponent {
  largeur = 1100;
}

describe('HeatmapComponent', () => {
  let depot: HeatmapRepositoryFactice;
  let fixture: ComponentFixture<CadreComponent>;
  let rendu: HTMLElement;

  beforeEach(() => {
    depot = new HeatmapRepositoryFactice();
    TestBed.configureTestingModule({
      imports: [CadreComponent],
      providers: [provideNoopAnimations(), { provide: HEATMAP_REPOSITORY, useValue: depot }, { provide: FOND_DE_CARTE, useValue: null }],
    });
    fixture = TestBed.createComponent(CadreComponent);
    fixture.detectChanges();
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  const texte = (e: Element | null): string => (e?.textContent ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
  const annonce = (): string => texte(rendu.querySelector('.hm__masque[role="status"]'));
  const lignes = (): string[] => Array.from(rendu.querySelectorAll('app-tableau-quartiers .tq__nom')).map((n) => texte(n));
  const boutonPeriode = (libelle: string): HTMLButtonElement =>
    Array.from(rendu.querySelectorAll<HTMLButtonElement>('.fh__bouton')).find((b) => texte(b) === libelle)!;
  function repondre(...args: Parameters<HeatmapRepositoryFactice['appels']['repondre']>): void {
    depot.appels.repondre(...args);
    fixture.detectChanges();
  }

  describe('premier chargement', () => {
    it('lit les 30 derniers jours dès l’ouverture et l’annonce, sans afficher de carte vide', () => {
      expect(depot.appels.parametres()).toEqual(['30j']);
      expect(texte(rendu.querySelector('.hm__attente'))).toBe('Chargement de la carte…');
      expect(annonce()).toBe('Chargement de la carte des 30 derniers jours…');
      expect(rendu.querySelectorAll('[role="status"], [aria-live]').length).withContext('une seule zone d’annonce').toBe(1);
      expect(rendu.querySelector('app-carte-densite')).toBeNull();
      expect(rendu.querySelector('app-tableau-quartiers')).toBeNull();
      expect(texte(rendu.querySelector('h1'))).toBe('Carte des demandes');
    });

    it('affiche résumé, carte, légende et tableau de la heatmap reçue, et l’annonce', () => {
      repondre(heatmapAbidjan());
      expect(rendu.querySelector('.hm__attente')).toBeNull();
      expect(rendu.querySelector('app-resume-heatmap')).not.toBeNull();
      expect(rendu.querySelectorAll('app-carte-densite path.cd__zone').length).toBe(3);
      expect(texte(rendu.querySelector('.ld__titre'))).toBe('Demandes par quartier');
      expect(lignes()).toEqual(['Angré', 'Cocody', 'Riviera']);
      expect(annonce()).toBe('Carte des 30 derniers jours : 9 demandes dans 2 quartiers sur 3.');
      expect(rendu.querySelector('.cd__carte')?.getAttribute('aria-label')).toBe('Carte des demandes par quartier (30 derniers jours)');
    });

    it('un échec sans carte : le message en alerte et « Réessayer », qui relit', () => {
      depot.appels.echouer({ type: 'ACCES_REFUSE', motif: null });
      fixture.detectChanges();
      const alerte = rendu.querySelector('.hm__erreur[role="alert"]');
      expect(texte(alerte?.querySelector('p') ?? null)).toBe(
        'Accès refusé : la carte des demandes est réservée aux administrateurs actifs.',
      );
      expect(rendu.querySelector('.hm__attente')).toBeNull();

      alerte!.querySelector<HTMLButtonElement>('.hm__reessayer')!.click();
      fixture.detectChanges();
      expect(depot.appels.nombre).toBe(2);
      expect(rendu.querySelector('.hm__erreur')).toBeNull();
      expect(rendu.querySelector('.hm__attente')).not.toBeNull();
    });

    it('référentiel sans quartier : le dit, sans carte ni tableau', () => {
      repondre(heatmapDeTest({ quartiers: [] }));
      expect(texte(rendu.querySelector('.hm__vide-titre'))).toBe('Aucun quartier dans le référentiel');
      expect(rendu.querySelector('app-carte-densite')).toBeNull();
      expect(rendu.querySelector('app-tableau-quartiers')).toBeNull();
    });
  });

  describe('période', () => {
    beforeEach(() => repondre(heatmapAbidjan()));

    it('change de période : la carte reste affichée, atténuée et marquée occupée, jusqu’à la réponse', () => {
      boutonPeriode('7 jours').click();
      fixture.detectChanges();

      expect(depot.appels.parametres()).toEqual(['7j']);
      const section = rendu.querySelector('.hm__carte')!;
      expect(section.getAttribute('aria-busy')).toBe('true');
      expect(section.classList).toContain('hm__carte--attente');
      expect(lignes()).toEqual(['Angré', 'Cocody', 'Riviera']);
      expect(rendu.querySelector('.hm__attente')).withContext('pas d’attente plein écran : la carte reste').toBeNull();
      expect(boutonPeriode('7 jours').getAttribute('aria-pressed')).toBe('true');
      expect(annonce()).toBe('Chargement de la carte des 7 derniers jours…');
      expect(rendu.querySelector<HTMLButtonElement>('.hm__actualiser')!.disabled).toBeTrue();

      repondre(heatmapAbidjan({ periode: '7j' }));
      expect(section.getAttribute('aria-busy')).toBe('false');
      expect(section.classList).not.toContain('hm__carte--attente');
      expect(rendu.querySelector('caption')?.textContent).toContain('7 derniers jours');
      expect(rendu.querySelector('.cd__carte')?.getAttribute('aria-label')).toBe('Carte des demandes par quartier (7 derniers jours)');
    });

    it('un échec garde la carte affichée, la nomme dans un bandeau, et remet le filtre sur sa période', () => {
      boutonPeriode('90 jours').click();
      fixture.detectChanges();
      depot.appels.echouer({ type: 'INDISPONIBLE' });
      fixture.detectChanges();

      expect(texte(rendu.querySelector('.hm__erreur--bandeau p'))).toBe(
        'La carte des 90 derniers jours n’a pas pu être chargée. Le serveur n’a pas pu calculer la carte. Réessayez dans un instant.',
      );
      expect(lignes()).toEqual(['Angré', 'Cocody', 'Riviera']);
      expect(boutonPeriode('30 jours').getAttribute('aria-pressed')).toBe('true');

      rendu.querySelector<HTMLButtonElement>('.hm__reessayer')!.click();
      expect(depot.appels.parametres()).toEqual(['90j']);
    });

    it('« Actualiser » relit la période affichée', () => {
      rendu.querySelector<HTMLButtonElement>('.hm__actualiser')!.click();
      expect(depot.appels.nombre).toBe(2);
      expect(depot.appels.parametres()).toEqual(['30j']);
    });
  });

  describe('catégorie', () => {
    beforeEach(() => repondre(heatmapAbidjan()));

    it('filtre carte, légende, résumé et tableau ensemble, sans requête, et l’annonce', async () => {
      const liste = await TestbedHarnessEnvironment.loader(fixture).getHarness(MatSelectHarness);
      await liste.open();
      await liste.clickOptions({ text: 'Ménage (1)' });
      fixture.detectChanges();

      expect(depot.appels.nombre).toBe(1);
      expect(texte(rendu.querySelector('.ld__titre'))).toBe('Demandes (Ménage) par quartier');
      expect(lignes()).toEqual(['Angré', 'Cocody', 'Riviera']);
      expect(texte(rendu.querySelector('.tq__nombre'))).toBe('1');
      expect(Array.from(rendu.querySelectorAll('.cd__repere')).map((r) => r.getAttribute('aria-label'))).toContain(
        'Angré : 1 demande (Ménage)',
      );
      expect(texte(rendu.querySelector('.rh__indicateur dd'))).toBe('1');
      expect(annonce()).toBe('Carte des 30 derniers jours, Ménage : 1 demande dans 1 quartier sur 3.');
    });
  });

  describe('clavier et accessibilité', () => {
    beforeEach(() => repondre(heatmapAbidjan()));

    it('un lien d’évitement, avant la carte, amène au tableau des quartiers', () => {
      const evitement = rendu.querySelector<HTMLButtonElement>('.hm__evitement')!;
      const carte = rendu.querySelector('.cd__carte')!;
      expect(evitement.compareDocumentPosition(carte) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      evitement.click();
      expect(document.activeElement).toBe(rendu.querySelector('caption'));
    });

    it('une seule zone d’annonce polie, et un seul titre de niveau 1', () => {
      expect(rendu.querySelectorAll('[aria-live="polite"]').length).toBe(1);
      expect(rendu.querySelectorAll('h1').length).toBe(1);
    });

    for (const sombre of [false, true]) {
      it(`thème ${sombre ? 'sombre' : 'clair'} : titre, sous-titre et bandeau d’erreur lisibles (AA)`, () => {
        appliquerThemeDeTest(sombre);
        boutonPeriode('90 jours').click();
        fixture.detectChanges();
        depot.appels.echouer({ type: 'HORS_LIGNE' });
        fixture.detectChanges();
        for (const element of Array.from(rendu.querySelectorAll<HTMLElement>('.hm__titre, .hm__sous-titre, .hm__erreur p'))) {
          expect(contrasteDe(element)).withContext(texte(element)).toBeGreaterThanOrEqual(4.5);
        }
      });
    }
  });

  describe('place disponible', () => {
    for (const largeur of [1100, 358]) {
      it(`aucun débordement horizontal à ${largeur} px (contenu de la coque)`, () => {
        fixture.componentInstance.largeur = largeur;
        repondre(heatmapAbidjan());
        fixture.detectChanges();
        const cadre = rendu.querySelector<HTMLElement>('.cadre')!;
        expect(cadre.scrollWidth).withContext('cadre').toBeLessThanOrEqual(cadre.clientWidth);
        const carte = rendu.querySelector<HTMLElement>('.cd__carte')!;
        expect(carte.getBoundingClientRect().width).toBeLessThanOrEqual(largeur);
      });
    }
  });
});
