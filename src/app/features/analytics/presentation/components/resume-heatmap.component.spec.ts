import { ComponentFixture, TestBed } from '@angular/core/testing';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { vueHeatmap } from '../../domain/models/vue-heatmap.model';
import { heatmapAbidjan } from '../../testing/donnees';
import { ResumeHeatmapComponent } from './resume-heatmap.component';

describe('ResumeHeatmapComponent', () => {
  const heatmap = heatmapAbidjan();
  let fixture: ComponentFixture<ResumeHeatmapComponent>;
  let rendu: HTMLElement;

  function afficher(categorie: string | null): void {
    fixture.componentRef.setInput('heatmap', heatmap);
    fixture.componentRef.setInput('vue', vueHeatmap(heatmap, categorie));
    fixture.componentRef.setInput('categorie', categorie);
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ResumeHeatmapComponent] });
    fixture = TestBed.createComponent(ResumeHeatmapComponent);
    afficher(null);
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  const texte = (e: Element | null): string => (e?.textContent ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
  const indicateurs = (): [string, string][] =>
    Array.from(rendu.querySelectorAll('.rh__indicateur')).map((i) => [texte(i.querySelector('dt')), texte(i.querySelector('dd'))]);

  it('donne les indicateurs de la vue : demandes sur la carte, quartiers concernés', () => {
    expect(indicateurs()).toEqual([
      ['Demandes sur la carte', '9'],
      ['Quartiers avec des demandes', '2 sur 3'],
    ]);
  });

  it('dit ce que la carte ne montre pas (demandes hors carte) et la fenêtre de calcul avec sa fraîcheur', () => {
    expect(texte(rendu.querySelector('.rh__couverture'))).toBe(
      '12 demandes sur la période, dont 3 hors carte : 2 sans position, 1 hors des zones des quartiers.',
    );
    expect(texte(rendu.querySelector('.rh__fenetre'))).toBe(
      'Du 26/11/2026 à 10:00 au 26/12/2026 à 10:00 · Calculée le 26/12/2026 à 10:00 · mise à jour au plus tôt à 11:00',
    );
  });

  it('avec un filtre : les indicateurs de la catégorie ; la couverture reste celle de toutes les catégories, et le dit', () => {
    afficher('PLOMBERIE');
    expect(indicateurs()).toEqual([
      ['Demandes (Plomberie) sur la carte', '5'],
      ['Quartiers avec des demandes', '2 sur 3'],
    ]);
    expect(texte(rendu.querySelector('.rh__couverture'))).toMatch(/^Toutes catégories : 12 demandes sur la période/);
  });

  for (const sombre of [false, true]) {
    it(`thème ${sombre ? 'sombre' : 'clair'} : textes lisibles (AA)`, () => {
      appliquerThemeDeTest(sombre);
      for (const element of Array.from(rendu.querySelectorAll<HTMLElement>('dt, dd, .rh__couverture, .rh__fenetre'))) {
        expect(contrasteDe(element)).withContext(texte(element)).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
