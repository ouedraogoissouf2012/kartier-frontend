import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatSelectHarness } from '@angular/material/select/testing';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { choixCategories } from '../../domain/models/vue-heatmap.model';
import { heatmapAbidjan } from '../../testing/donnees';
import { FiltresHeatmapComponent } from './filtres-heatmap.component';

describe('FiltresHeatmapComponent', () => {
  let fixture: ComponentFixture<FiltresHeatmapComponent>;
  let rendu: HTMLElement;
  let periodes: string[];
  let categories: (string | null)[];

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [FiltresHeatmapComponent], providers: [provideNoopAnimations()] });
    fixture = TestBed.createComponent(FiltresHeatmapComponent);
    fixture.componentRef.setInput('periode', '30j');
    fixture.componentRef.setInput('categorie', null);
    fixture.componentRef.setInput('choix', choixCategories(heatmapAbidjan()));
    periodes = [];
    categories = [];
    fixture.componentInstance.periodeChange.subscribe((p) => periodes.push(p));
    fixture.componentInstance.categorieChange.subscribe((c) => categories.push(c));
    fixture.detectChanges();
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  const boutons = (): HTMLButtonElement[] => Array.from(rendu.querySelectorAll<HTMLButtonElement>('.fh__bouton'));

  it('la période est un groupe nommé de trois boutons à bascule ; seul celui de la période choisie est enfoncé', () => {
    expect(rendu.querySelector('fieldset legend')?.textContent?.trim()).toBe('Période');
    expect(boutons().map((b) => b.textContent?.trim())).toEqual(['7 jours', '30 jours', '90 jours']);
    expect(boutons().map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
    expect(boutons().every((b) => b.type === 'button')).toBeTrue();
  });

  it('choisir une autre période l’émet ; la période déjà choisie, non', () => {
    boutons()[0].click();
    boutons()[1].click();
    boutons()[2].click();
    expect(periodes).toEqual(['7j', '90j']);
  });

  it('suit la période reçue', () => {
    fixture.componentRef.setInput('periode', '90j');
    fixture.detectChanges();
    expect(boutons().map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true']);
  });

  it('propose « Toutes » puis chaque catégorie, avec ses demandes sur la carte pendant la période', async () => {
    const liste = await TestbedHarnessEnvironment.loader(fixture).getHarness(MatSelectHarness);
    expect(await liste.getValueText()).toBe('Toutes les catégories (9)');
    await liste.open();
    const options = await liste.getOptions();
    const textes = await Promise.all(options.map((o) => o.getText()));
    expect(textes.length).toBe(13);
    expect(textes.slice(0, 3)).toEqual(['Toutes les catégories (9)', 'Plomberie (5)', 'Électricité (0)']);
    expect(textes).toContain('Cuisine (3)');
  });

  it('choisir une catégorie l’émet ; revenir à « Toutes » émet null', async () => {
    const liste = await TestbedHarnessEnvironment.loader(fixture).getHarness(MatSelectHarness);
    await liste.open();
    await liste.clickOptions({ text: 'Cuisine (3)' });
    fixture.componentRef.setInput('categorie', 'CUISINE');
    fixture.detectChanges();
    expect(await liste.getValueText()).toBe('Cuisine (3)');
    await liste.open();
    await liste.clickOptions({ text: 'Toutes les catégories (9)' });
    expect(categories).toEqual(['CUISINE', null]);
  });

  it('sans heatmap reçue (chargement, refus) : rien à filtrer, liste désactivée et sans nombre trompeur', async () => {
    fixture.componentRef.setInput('choix', []);
    fixture.detectChanges();
    const liste = await TestbedHarnessEnvironment.loader(fixture).getHarness(MatSelectHarness);
    expect(await liste.isDisabled()).toBeTrue();
    expect(await liste.getValueText()).toBe('Toutes les catégories');
  });

  it('la liste est nommée « Catégorie » et dit ce que comptent les nombres', async () => {
    expect(rendu.querySelector('mat-label')?.textContent?.trim()).toBe('Catégorie');
    expect(rendu.querySelector('mat-hint')?.textContent?.trim()).toBe('Entre parenthèses : demandes sur la carte');
  });

  for (const sombre of [false, true]) {
    it(`thème ${sombre ? 'sombre' : 'clair'} : dans la liste ouverte, l’option choisie reste lisible (AA)`, async () => {
      appliquerThemeDeTest(sombre);
      const liste = await TestbedHarnessEnvironment.loader(fixture).getHarness(MatSelectHarness);
      await liste.open();
      const choisie = document.querySelector<HTMLElement>('.k-liste-lisible mat-option[aria-selected="true"] .mdc-list-item__primary-text');
      expect(choisie?.textContent?.trim()).toBe('Toutes les catégories (9)');
      choisie!.style.transition = 'none';
      expect(contrasteDe(choisie!)).toBeGreaterThanOrEqual(4.5);
      await liste.close();
    });

    it(`thème ${sombre ? 'sombre' : 'clair'} : libellés et boutons lisibles (AA), y compris le bouton choisi`, () => {
      appliquerThemeDeTest(sombre);
      for (const element of [rendu.querySelector<HTMLElement>('legend')!, ...boutons()]) {
        expect(contrasteDe(element)).withContext(element.textContent ?? '').toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
