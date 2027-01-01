import { ComponentFixture, TestBed } from '@angular/core/testing';
import { couleurCalculee, couleurCalculeeTexte, ratioContraste } from '../../../../core/theme/testing/contraste';
import { contrasteDe, fondEffectif } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { echelleDensite } from '../../domain/models/densite.model';
import { LegendeDensiteComponent } from './legende-densite.component';

describe('LegendeDensiteComponent', () => {
  let fixture: ComponentFixture<LegendeDensiteComponent>;
  let rendu: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [LegendeDensiteComponent] });
    fixture = TestBed.createComponent(LegendeDensiteComponent);
    fixture.componentRef.setInput('echelle', echelleDensite(100));
    fixture.componentRef.setInput('titre', 'Demandes par quartier');
    fixture.detectChanges();
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  const pastilles = (): HTMLElement[] => Array.from(rendu.querySelectorAll<HTMLElement>('.ld__pastille'));

  it('donne chaque classe par ses bornes, sous un titre qui nomme la mesure (liste étiquetée par ce titre)', () => {
    const liste = rendu.querySelector('ul.ld__classes')!;
    expect(document.getElementById(liste.getAttribute('aria-labelledby')!)?.textContent?.trim()).toBe('Demandes par quartier');
    expect(Array.from(rendu.querySelectorAll('.ld__libelle')).map((l) => l.textContent?.trim())).toEqual([
      'Aucune demande',
      '1 à 25',
      '26 à 50',
      '51 à 75',
      '76 à 100',
    ]);
  });

  it('les pastilles sont décoratives (le texte porte l’information) et prennent la teinte de leur classe', () => {
    expect(pastilles().every((p) => p.getAttribute('aria-hidden') === 'true')).toBeTrue();
    for (const sombre of [false, true]) {
      appliquerThemeDeTest(sombre);
      const couleurs = pastilles().slice(1).map((p) => getComputedStyle(p).backgroundColor);
      expect(couleurs).withContext(`sombre=${sombre}`).toEqual(
        [1, 2, 3, 4].map((t) => couleurCalculeeTexte(`var(--k-densite-${t})`)),
      );
    }
  });

  it('la pastille « aucune demande » est un contour pointillé, comme sa zone sur la carte', () => {
    const zero = getComputedStyle(pastilles()[0]);
    expect(zero.borderTopStyle).toBe('dashed');
    expect(zero.borderTopColor).toBe(couleurCalculeeTexte('var(--k-densite-0)'));
  });

  it('suit l’échelle reçue (peu de demandes : une classe par valeur)', () => {
    fixture.componentRef.setInput('echelle', echelleDensite(2));
    fixture.detectChanges();
    expect(Array.from(rendu.querySelectorAll('.ld__libelle')).map((l) => l.textContent?.trim())).toEqual(['Aucune demande', '1', '2']);
    expect(pastilles()[2].classList).toContain('ld__pastille--t4');
  });

  for (const sombre of [false, true]) {
    it(`thème ${sombre ? 'sombre' : 'clair'} : plus la densité est forte, plus la pastille se détache du fond (rampe ordinale)`, () => {
      appliquerThemeDeTest(sombre);
      const ratios = pastilles().slice(1).map((p) =>
        ratioContraste(couleurCalculee(getComputedStyle(p).backgroundColor), fondEffectif(p.parentElement!)),
      );
      for (let i = 1; i < ratios.length; i++) {
        expect(ratios[i]).withContext(`teinte ${i + 1} contre ${i} : ${ratios.map((r) => r.toFixed(2)).join(' < ')}`).toBeGreaterThan(ratios[i - 1]);
      }
    });

    it(`thème ${sombre ? 'sombre' : 'clair'} : textes AA, et chaque pastille se détache de son fond (2:1 au moins)`, () => {
      appliquerThemeDeTest(sombre);
      for (const texte of Array.from(rendu.querySelectorAll<HTMLElement>('.ld__titre, .ld__libelle'))) {
        expect(contrasteDe(texte)).withContext(texte.textContent ?? '').toBeGreaterThanOrEqual(4.5);
      }
      for (const pastille of pastilles().slice(1)) {
        const ratio = ratioContraste(couleurCalculee(getComputedStyle(pastille).backgroundColor), fondEffectif(pastille.parentElement!));
        expect(ratio).withContext(pastille.className).toBeGreaterThanOrEqual(2);
      }
    });
  }
});
