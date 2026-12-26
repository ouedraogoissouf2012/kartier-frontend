import { Component, Input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { LigneQuartier, vueHeatmap } from '../../domain/models/vue-heatmap.model';
import { heatmapAbidjan, heatmapDeTest, quartierDeTest } from '../../testing/donnees';
import { TableauQuartiersComponent } from './tableau-quartiers.component';

const heatmap = heatmapAbidjan();

@Component({
  standalone: true,
  imports: [TableauQuartiersComponent],
  template: `
    <div [style.width.px]="largeur">
      <app-tableau-quartiers [lignes]="lignes" [categorie]="categorie" [regles]="regles" periode="30j"></app-tableau-quartiers>
    </div>
  `,
})
class HoteComponent {
  @Input() largeur = 900;
  @Input() lignes: readonly LigneQuartier[] = vueHeatmap(heatmap, null).lignes;
  @Input() categorie: string | null = null;
  regles = heatmap.regles;
}

describe('TableauQuartiersComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;

  function afficher(changements: Partial<HoteComponent> = {}): void {
    for (const [cle, valeur] of Object.entries(changements)) {
      fixture.componentRef.setInput(cle, valeur);
    }
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HoteComponent] });
    fixture = TestBed.createComponent(HoteComponent);
    fixture.detectChanges();
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  const lignes = (): HTMLTableRowElement[] => Array.from(rendu.querySelectorAll<HTMLTableRowElement>('tbody tr'));
  const cellule = (ligne: HTMLTableRowElement, classe: string): HTMLElement => ligne.querySelector<HTMLElement>(`.${classe}`)!;
  const texte = (element: Element | null): string => (element?.textContent ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();

  it('est un vrai tableau, avec une légende qui dit son ordre et sa période, et des en-têtes de colonnes', () => {
    expect(rendu.querySelector('table')?.getAttribute('role')).toBe('table');
    expect(texte(rendu.querySelector('caption'))).toBe('Quartiers, du plus au moins demandé (30 derniers jours)');
    expect(Array.from(rendu.querySelectorAll('thead th')).map((th) => texte(th))).toEqual([
      'Quartier',
      'Demandes',
      'Catégorie dominante',
      'Satisfaction des clients',
    ]);
    expect(Array.from(rendu.querySelectorAll('thead th')).every((th) => th.getAttribute('scope') === 'col')).toBeTrue();
  });

  it('une ligne par quartier, dans l’ordre reçu (du plus au moins demandé), le quartier en en-tête de ligne', () => {
    expect(lignes().map((l) => texte(l.querySelector('th[scope="row"] .tq__nom')))).toEqual(['Angré', 'Cocody', 'Riviera']);
    expect(texte(lignes()[0].querySelector('.tq__ville'))).toBe('Abidjan');
  });

  it('donne les mêmes données que la carte : demandes, catégorie dominante, satisfaction', () => {
    const [angre, cocody, riviera] = lignes();
    expect(texte(cellule(angre, 'tq__nombre'))).toBe('7');
    expect(texte(angre.querySelector('.tq__libelle-categorie'))).toBe('Cuisine');
    expect(texte(cellule(angre, 'tq__valeur'))).toBe('75,0 %');
    expect(texte(cellule(angre, 'tq__detail'))).toBe('6 notes de 4 ou 5 étoiles sur 8');

    expect(texte(cellule(cocody, 'tq__valeur'))).toBe('Non calculée');
    expect(texte(cellule(cocody, 'tq__detail'))).toBe('2 notes sur 5 requises');

    expect(texte(cellule(riviera, 'tq__nombre'))).toBe('0');
    expect(rendu.querySelector('.tq__total')).withContext('« sur N » seulement avec un filtre de catégorie').toBeNull();
    expect(texte(cellule(riviera, 'tq__c-dominante'))).toBe('Aucune demande');
  });

  it('la teinte de densité de chaque ligne est décorative (le nombre est écrit)', () => {
    const pastilles = Array.from(rendu.querySelectorAll('.tq__pastille'));
    expect(pastilles.length).toBe(3);
    expect(pastilles.every((p) => p.getAttribute('aria-hidden') === 'true')).toBeTrue();
    expect(pastilles.map((p) => Array.from(p.classList).find((c) => c.startsWith('tq__pastille--t')))).toEqual([
      'tq__pastille--t4',
      'tq__pastille--t1',
      'tq__pastille--t0',
    ]);
  });

  it('avec un filtre de catégorie : la colonne nomme la catégorie, et chaque nombre dit sur combien au total', () => {
    afficher({ lignes: vueHeatmap(heatmap, 'PLOMBERIE').lignes, categorie: 'PLOMBERIE' });
    expect(texte(rendu.querySelectorAll('thead th')[1])).toBe('Demandes (Plomberie)');
    const [angre] = lignes();
    expect(texte(cellule(angre, 'tq__nombre'))).toBe('3');
    expect(texte(cellule(angre, 'tq__total'))).toBe('sur 7');
    expect(texte(angre.querySelector('.tq__libelle-categorie'))).toBe('Cuisine');
  });

  it('explique la règle de satisfaction envoyée par le serveur', () => {
    expect(texte(rendu.querySelector('.tq__note'))).toBe(
      'Satisfaction : part des notes de 4 ou 5 étoiles parmi les notes des clients révélées sur la période, publiée à partir de 5 notes.',
    );
  });

  it('écrit les noms reçus du serveur comme du texte', () => {
    afficher({ lignes: vueHeatmap(heatmapDeTest({ quartiers: [quartierDeTest({ nom: '<b>Gros</b>' })] }), null).lignes });
    expect(rendu.querySelector('tbody b')).toBeNull();
    expect(texte(rendu.querySelector('.tq__nom'))).toBe('<b>Gros</b>');
  });

  it('se laisse atteindre par le lien d’évitement de la carte (légende focalisable par script)', () => {
    const tableau = fixture.debugElement.query(By.directive(TableauQuartiersComponent)).componentInstance as TableauQuartiersComponent;
    tableau.focaliser();
    expect(document.activeElement).toBe(rendu.querySelector('caption'));
  });

  describe('selon la place', () => {
    it('large (≥ 640 px) : un tableau à colonnes, sans débordement', () => {
      afficher({ largeur: 900 });
      expect(getComputedStyle(lignes()[0]).display).toBe('table-row');
      expect(getComputedStyle(rendu.querySelector('thead')!).position).not.toBe('absolute');
      const cadre = rendu.querySelector<HTMLElement>('app-tableau-quartiers')!;
      expect(cadre.scrollWidth).toBeLessThanOrEqual(cadre.clientWidth);
    });

    it('étroit (téléphone) : une carte par quartier, étiquettes visibles, sans débordement', () => {
      afficher({ largeur: 358 });
      expect(getComputedStyle(lignes()[0]).display).toBe('grid');
      expect(getComputedStyle(rendu.querySelector('thead')!).position).toBe('absolute');
      expect(getComputedStyle(cellule(lignes()[0], 'tq__c-dominante'), '::before').content).toBe('"Catégorie dominante"');
      const cadre = rendu.querySelector<HTMLElement>('app-tableau-quartiers')!;
      expect(cadre.scrollWidth).toBeLessThanOrEqual(cadre.clientWidth);
    });

    it('un nom de quartier très long passe à la ligne au lieu de déborder', () => {
      afficher({
        largeur: 358,
        lignes: vueHeatmap(heatmapDeTest({ quartiers: [quartierDeTest({ nom: 'Quartier'.repeat(12) })] }), null).lignes,
      });
      const cadre = rendu.querySelector<HTMLElement>('app-tableau-quartiers')!;
      expect(cadre.scrollWidth).toBeLessThanOrEqual(cadre.clientWidth);
    });
  });

  for (const sombre of [false, true]) {
    it(`thème ${sombre ? 'sombre' : 'clair'} : tous les textes atteignent AA, en tableau comme en cartes`, () => {
      appliquerThemeDeTest(sombre);
      for (const largeur of [900, 358]) {
        afficher({ largeur });
        // En cartes, les en-têtes de colonnes sont masqués (lus par les lecteurs d'écran) : seuls les textes visibles comptent.
        const visibles = 'caption, .tq__nom, .tq__ville, .tq__nombre, .tq__total, .tq__valeur, .tq__detail, .tq__aucune, .tq__note, .tq__categorie';
        const textes = Array.from(rendu.querySelectorAll<HTMLElement>(largeur === 900 ? `thead th, ${visibles}` : visibles));
        expect(textes.length).toBeGreaterThan(10);
        for (const element of textes) {
          expect(contrasteDe(element)).withContext(`${largeur} px ${element.className} « ${texte(element)} »`).toBeGreaterThanOrEqual(4.5);
        }
      }
    });
  }
});
