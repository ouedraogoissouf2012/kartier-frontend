import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { composer, couleurCalculee, couleurCalculeeTexte, ratioContraste } from '../../../../core/theme/testing/contraste';
import { contrasteDe, fondEffectif } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { RetentionCohortes } from '../../domain/models/cohortes.model';
import { VueCohortes, vueCohortes } from '../../domain/models/vue-cohortes.model';
import { cohorteDeTest, retentionDeTest } from '../../testing/donnees-cohortes';
import { MatriceRetentionComponent } from './matrice-retention.component';

/**
 * Quatre cohortes de clients vues le 25/12/2026, qui couvrent toute l'échelle et les deux états sans mesure :
 * juin (10 %, 30 %, 50 %), juillet (70 %, 90 %, 100 %), août (aucun client inscrit), septembre (25 %, 50 %, J90 en cours).
 */
function retentionComplete(): RetentionCohortes {
  const calculeLe = new Date(2026, 11, 25, 10, 0, 0);
  const mois = (numero: number) => ({ annee: 2026, numero });
  return retentionDeTest({
    calculeLe,
    plage: { depuis: mois(6), jusqua: mois(9) },
    cohortes: [
      cohorteDeTest(mois(6), calculeLe, { inscrits: 10, actifs: [1, 3, 5] }),
      cohorteDeTest(mois(7), calculeLe, { inscrits: 10, actifs: [7, 9, 10] }),
      cohorteDeTest(mois(8), calculeLe, { inscrits: 0 }, { inscrits: 3, actifs: [1, 1, 1] }),
      cohorteDeTest(mois(9), calculeLe, { inscrits: 4, actifs: [1, 2, 0] }),
    ],
  });
}

/** La matrice dans un cadre de largeur donnée (la place que lui laisse la page). */
@Component({
  standalone: true,
  imports: [MatriceRetentionComponent],
  template: `<div [style.width.px]="largeur"><app-matrice-retention [vue]="vue"></app-matrice-retention></div>`,
})
class CadreComponent {
  largeur = 900;
  vue: VueCohortes = vueCohortes(retentionComplete(), 'clients');
}

describe('MatriceRetentionComponent (la matrice EST un tableau : une seule structure pour l’œil et le lecteur d’écran)', () => {
  let fixture: ComponentFixture<CadreComponent>;
  let rendu: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [CadreComponent] });
    fixture = TestBed.createComponent(CadreComponent);
    fixture.detectChanges();
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  const texte = (e: Element | null): string => (e?.textContent ?? '').replace(/\s/g, ' ').replace(/\s+/g, ' ').trim();
  const lignes = (): HTMLTableRowElement[] => Array.from(rendu.querySelectorAll<HTMLTableRowElement>('table tbody tr'));
  const cellules = (): HTMLTableCellElement[] => Array.from(rendu.querySelectorAll<HTMLTableCellElement>('table tbody td'));
  const cellule = (ligne: number, colonne: number): HTMLTableCellElement => lignes()[ligne].querySelectorAll('td')[colonne];
  const valeur = (td: Element): string => texte(td.querySelector('.mr__valeur'));
  const detail = (td: Element): string => texte(td.querySelector('.mr__detail'));

  describe('structure', () => {
    it('un vrai tableau, titré par sa légende (segment, axe, plage)', () => {
      const table = rendu.querySelector('table')!;
      expect(table.getAttribute('role')).toBeNull();
      expect(texte(table.querySelector('caption'))).toBe('Rétention des clients par mois d’inscription, de juin 2026 à septembre 2026');
    });

    it('en-têtes de colonnes : la cohorte, puis un jalon par colonne', () => {
      const entetes = Array.from(rendu.querySelectorAll('table thead th'));
      expect(entetes.map((th) => texte(th))).toEqual(['Mois d’inscription', 'J+30', 'J+60', 'J+90']);
      expect(entetes.every((th) => th.getAttribute('scope') === 'col')).toBeTrue();
    });

    it('en-têtes de lignes : le mois en toutes lettres et ses inscrits, du plus ancien au plus récent', () => {
      const entetes = lignes().map((tr) => tr.querySelector('th')!);
      expect(entetes.every((th) => th.getAttribute('scope') === 'row')).toBeTrue();
      expect(entetes.map((th) => [texte(th.querySelector('.mr__mois')), texte(th.querySelector('.mr__inscrits'))])).toEqual([
        ['Juin 2026', '10 inscrits'],
        ['Juillet 2026', '10 inscrits'],
        ['Août 2026', '0 inscrit'],
        ['Septembre 2026', '4 inscrits'],
      ]);
    });

    it('une cellule par jalon, dont la valeur est toujours écrite', () => {
      expect(lignes().map((tr) => tr.querySelectorAll('td').length)).toEqual([3, 3, 3, 3]);
      expect(lignes().map((tr) => Array.from(tr.querySelectorAll('td')).map(valeur))).toEqual([
        ['10,0 %', '30,0 %', '50,0 %'],
        ['70,0 %', '90,0 %', '100,0 %'],
        ['Aucun inscrit', 'Aucun inscrit', 'Aucun inscrit'],
        ['25,0 %', '50,0 %', 'En cours'],
      ]);
      expect(detail(cellule(0, 0))).toBe('1 actif sur 10');
      expect(detail(cellule(3, 2))).toBe('dès le 30/12/2026');
      expect(cellule(2, 0).querySelector('.mr__detail')).toBeNull();
    });

    it('chaque cellule porte la classe de son état : niveau de la mesure, en cours, sans inscrit', () => {
      const etats = cellules().map((td) => Array.from(td.classList).filter((c) => c.startsWith('mr__cellule--')));
      expect(etats).toEqual([
        ['mr__cellule--n1'], ['mr__cellule--n2'], ['mr__cellule--n3'],
        ['mr__cellule--n4'], ['mr__cellule--n5'], ['mr__cellule--n5'],
        ['mr__cellule--sans-inscrit'], ['mr__cellule--sans-inscrit'], ['mr__cellule--sans-inscrit'],
        ['mr__cellule--n2'], ['mr__cellule--n3'], ['mr__cellule--en-cours'],
      ]);
    });

    it('suit la vue reçue (autre segment)', () => {
      fixture.componentInstance.vue = vueCohortes(retentionComplete(), 'prestataires');
      fixture.detectChanges();
      expect(texte(rendu.querySelector('caption'))).toContain('Rétention des prestataires');
      expect(lignes().map((tr) => texte(tr.querySelector('.mr__inscrits')))).toEqual(['0 inscrit', '0 inscrit', '3 inscrits', '0 inscrit']);
    });
  });

  for (const sombre of [false, true]) {
    describe(`thème ${sombre ? 'sombre' : 'clair'}`, () => {
      beforeEach(() => {
        appliquerThemeDeTest(sombre);
        fixture.detectChanges();
      });

      it('une mesure prend la teinte de son niveau (jetons --k-retention-<n> du thème)', () => {
        const parNiveau = [cellule(0, 0), cellule(0, 1), cellule(0, 2), cellule(1, 0), cellule(1, 1)];
        expect(parNiveau.map((td) => getComputedStyle(td).backgroundColor)).toEqual(
          [1, 2, 3, 4, 5].map((n) => couleurCalculeeTexte(`var(--k-retention-${n})`)),
        );
      });

      it('rampe ordinale : plus le niveau est haut, plus la cellule se détache de la carte ; la plus faible à 2:1 au moins', () => {
        const parNiveau = [cellule(0, 0), cellule(0, 1), cellule(0, 2), cellule(1, 0), cellule(1, 1)];
        const fond = fondEffectif(rendu.querySelector('app-matrice-retention')!);
        const ratios = parNiveau.map((td) => ratioContraste(couleurCalculee(getComputedStyle(td).backgroundColor), fond));
        for (let i = 1; i < ratios.length; i++) {
          expect(ratios[i]).withContext(ratios.map((r) => r.toFixed(2)).join(' < ')).toBeGreaterThan(ratios[i - 1]);
        }
        expect(ratios[0]).toBeGreaterThanOrEqual(2);
      });

      it('tous les textes sont lisibles (AA, 4,5:1) sur leur fond, cellules teintées comprises', () => {
        const textes = Array.from(rendu.querySelectorAll<HTMLElement>('caption, th, .mr__mois, .mr__inscrits, .mr__valeur, .mr__detail'));
        expect(textes.length).toBeGreaterThan(30);
        for (const element of textes) {
          expect(contrasteDe(element)).withContext(`${element.className} « ${texte(element)} »`).toBeGreaterThanOrEqual(4.5);
        }
      });

      it('« en cours » : hachures neutres (jamais une teinte de l’échelle), texte lisible sur les traits comme entre eux', () => {
        const enCours = cellule(3, 2);
        const style = getComputedStyle(enCours);
        expect(style.backgroundImage).toContain('repeating-linear-gradient');
        expect([1, 2, 3, 4, 5].map((n) => couleurCalculeeTexte(`var(--k-retention-${n})`))).not.toContain(style.backgroundColor);
        const trait = couleurCalculee('var(--k-retention-en-cours-trait)');
        for (const element of Array.from(enCours.querySelectorAll<HTMLElement>('.mr__valeur, .mr__detail'))) {
          const encre = couleurCalculee(getComputedStyle(element).color);
          const entreTraits = fondEffectif(enCours);
          const surTrait = composer(trait, entreTraits);
          expect(ratioContraste(encre, entreTraits)).withContext(`${texte(element)} entre les traits`).toBeGreaterThanOrEqual(4.5);
          expect(ratioContraste(encre, surTrait)).withContext(`${texte(element)} sur un trait`).toBeGreaterThanOrEqual(4.5);
        }
      });

      it('« aucun inscrit » : ni teinte ni hachure, un contour pointillé (distinct de 0 % mesuré)', () => {
        const vide = getComputedStyle(cellule(2, 0));
        expect(vide.backgroundImage).toBe('none');
        expect(vide.borderTopStyle).toBe('dashed');
        expect(couleurCalculee(vide.backgroundColor).a).toBe(0);
        const mesuree = getComputedStyle(cellule(0, 0));
        expect(mesuree.backgroundImage).toBe('none');
        expect(mesuree.borderTopStyle).not.toBe('dashed');
      });
    });
  }

  it('les cellules sont séparées par la surface (2 px au moins) : deux teintes voisines ne se fondent pas', () => {
    const table = getComputedStyle(rendu.querySelector('table')!);
    expect(table.borderCollapse).toBe('separate');
    const [horizontal, vertical] = table.borderSpacing.split(' ').map((v) => parseFloat(v));
    expect(horizontal).toBeGreaterThanOrEqual(2);
    expect(vertical ?? horizontal).toBeGreaterThanOrEqual(2);
  });

  it('occupe toute la largeur de sa carte, colonnes de jalons de même largeur (lecture en colonnes alignées)', () => {
    fixture.componentInstance.largeur = 900;
    fixture.detectChanges();
    const hote = rendu.querySelector<HTMLElement>('app-matrice-retention')!;
    const styleHote = getComputedStyle(hote);
    const interieur = hote.clientWidth - parseFloat(styleHote.paddingLeft) - parseFloat(styleHote.paddingRight);
    expect(Math.abs(rendu.querySelector('table')!.getBoundingClientRect().width - interieur)).toBeLessThanOrEqual(1);
    const largeurs = Array.from(rendu.querySelectorAll('thead th.mr__entete--jalon')).map((th) => Math.round(th.getBoundingClientRect().width));
    expect(Math.max(...largeurs) - Math.min(...largeurs)).toBeLessThanOrEqual(1);
  });

  it('place réduite (≤ 420 px) : cellules et textes resserrés ; au large, la taille normale', () => {
    const tailleValeur = (): string => getComputedStyle(rendu.querySelector('td.mr__cellule--n1 .mr__valeur')!).fontSize;
    const espacement = (): string => getComputedStyle(rendu.querySelector('table')!).borderSpacing.split(' ')[0];
    fixture.componentInstance.largeur = 900;
    fixture.detectChanges();
    expect([tailleValeur(), espacement()]).toEqual(['15px', '3px']);
    fixture.componentInstance.largeur = 360;
    fixture.detectChanges();
    expect([tailleValeur(), espacement()]).toEqual(['13px', '2px']);
  });

  for (const largeur of [320, 390, 600, 1100]) {
    it(`tient dans ${largeur} px sans défilement horizontal`, () => {
      fixture.componentInstance.largeur = largeur;
      fixture.detectChanges();
      const hote = rendu.querySelector<HTMLElement>('app-matrice-retention')!;
      const table = rendu.querySelector<HTMLElement>('table')!;
      expect(table.getBoundingClientRect().width).toBeLessThanOrEqual(hote.getBoundingClientRect().width + 0.5);
      expect(hote.scrollWidth).toBeLessThanOrEqual(hote.clientWidth);
    });
  }
});
