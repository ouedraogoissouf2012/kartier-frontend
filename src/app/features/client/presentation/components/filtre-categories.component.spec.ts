import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CategorieService } from '../../../../shared/categories/categorie-service';
import { Rgba, composer, couleurCalculee, ratioContraste } from '../../../../core/theme/testing/contraste';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { FiltreCategoriesComponent } from './filtre-categories.component';

@Component({
  standalone: true,
  imports: [FiltreCategoriesComponent],
  template: `<app-filtre-categories [selection]="selection" (selectionChange)="recues.push($event)"></app-filtre-categories>`,
})
class HoteComponent {
  selection: CategorieService | null = null;
  recues: (CategorieService | null)[] = [];
}

describe('FiltreCategoriesComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;

  const boutons = (): HTMLButtonElement[] => Array.from(rendu.querySelectorAll<HTMLButtonElement>('.fc button'));
  const bouton = (libelle: string): HTMLButtonElement => boutons().find((b) => b.textContent!.includes(libelle))!;

  beforeEach(() => {
    fixture = TestBed.createComponent(HoteComponent);
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => appliquerThemeDeTest(false));

  it('propose « Toutes » puis les douze catégories du backend, dans un groupe nommé', () => {
    expect(rendu.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Catégorie de service');
    expect(boutons().map((b) => b.textContent!.trim())).toEqual([
      'Toutes', '🔧Plomberie', '⚡Électricité', '🌿Jardinage', '🧹Ménage', '🔒Gardiennage', '📚Cours particuliers',
      '📦Déménagement', '🎨Peinture', '💻Informatique', '🍳Cuisine', '👶Baby-sitting', '⚙️Autre',
    ]);
  });

  it('indique le choix courant par aria-pressed', () => {
    expect(bouton('Toutes').getAttribute('aria-pressed')).toBe('true');
    expect(bouton('Plomberie').getAttribute('aria-pressed')).toBe('false');
    fixture.componentInstance.selection = 'PLOMBERIE';
    fixture.detectChanges();
    expect(bouton('Toutes').getAttribute('aria-pressed')).toBe('false');
    expect(bouton('Plomberie').getAttribute('aria-pressed')).toBe('true');
  });

  it('émet la catégorie choisie, et null pour « Toutes »', () => {
    bouton('Électricité').click();
    fixture.componentInstance.selection = 'ELECTRICITE';
    fixture.detectChanges();
    bouton('Toutes').click();
    expect(fixture.componentInstance.recues).toEqual(['ELECTRICITE', null]);
  });

  it('n’émet rien quand on rechoisit le choix courant (pas de recherche inutile)', () => {
    bouton('Toutes').click();
    expect(fixture.componentInstance.recues).toEqual([]);
  });

  for (const sombre of [false, true]) {
    it(`colore la catégorie choisie à ses couleurs, lisibles (AA), en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      fixture.componentInstance.selection = 'JARDINAGE';
      fixture.detectChanges();
      const choisi = bouton('Jardinage');
      choisi.style.transition = 'none';
      const style = getComputedStyle(choisi);
      const lire = (c: string): Rgba => couleurCalculee(c);
      expect(lire(style.color)).toEqual(lire('var(--k-categorie-jardinage)'));
      const fond = composer(lire(style.backgroundColor), composer(lire('var(--k-card)'), lire('var(--k-canvas)')));
      expect(ratioContraste(lire(style.color), fond)).toBeGreaterThanOrEqual(4.5);
    });

    it(`garde les choix inactifs lisibles (AA) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      fixture.detectChanges();
      const inactif = bouton('Cuisine');
      inactif.style.transition = 'none';
      const style = getComputedStyle(inactif);
      const lire = (c: string): Rgba => couleurCalculee(c);
      const fond = composer(lire(style.backgroundColor), lire('var(--k-canvas)'));
      expect(ratioContraste(lire(style.color), fond)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
