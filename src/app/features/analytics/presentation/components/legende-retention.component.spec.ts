import { ComponentFixture, TestBed } from '@angular/core/testing';
import { couleurCalculeeTexte } from '../../../../core/theme/testing/contraste';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { LegendeRetentionComponent } from './legende-retention.component';

describe('LegendeRetentionComponent', () => {
  let fixture: ComponentFixture<LegendeRetentionComponent>;
  let rendu: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [LegendeRetentionComponent] });
    fixture = TestBed.createComponent(LegendeRetentionComponent);
    fixture.detectChanges();
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  const texte = (e: Element | null): string => (e?.textContent ?? '').replace(/\s/g, ' ').replace(/\s+/g, ' ').trim();
  const pastilles = (): HTMLElement[] => Array.from(rendu.querySelectorAll<HTMLElement>('.lr__pastille'));

  it('une liste titrée : les cinq classes par leurs bornes, puis les deux états sans mesure', () => {
    const liste = rendu.querySelector('ul.lr__entrees')!;
    expect(texte(document.getElementById(liste.getAttribute('aria-labelledby')!))).toBe('Part des inscrits actifs');
    expect(Array.from(rendu.querySelectorAll('.lr__libelle')).map((l) => texte(l))).toEqual([
      'Moins de 20 %',
      '20 à 39,9 %',
      '40 à 59,9 %',
      '60 à 79,9 %',
      '80 % et plus',
      'En cours : pas encore mesurable',
      'Aucun inscrit',
    ]);
  });

  it('les pastilles sont décoratives (le texte porte l’information), avec le motif de chaque état', () => {
    expect(pastilles().every((p) => p.getAttribute('aria-hidden') === 'true')).toBeTrue();
    expect(getComputedStyle(pastilles()[5]).backgroundImage).toContain('repeating-linear-gradient');
    expect(getComputedStyle(pastilles()[6]).borderTopStyle).toBe('dashed');
  });

  for (const sombre of [false, true]) {
    it(`thème ${sombre ? 'sombre' : 'clair'} : chaque pastille a la teinte de sa classe, textes AA`, () => {
      appliquerThemeDeTest(sombre);
      expect(pastilles().slice(0, 5).map((p) => getComputedStyle(p).backgroundColor)).toEqual(
        [1, 2, 3, 4, 5].map((n) => couleurCalculeeTexte(`var(--k-retention-${n})`)),
      );
      for (const element of Array.from(rendu.querySelectorAll<HTMLElement>('.lr__titre, .lr__libelle'))) {
        expect(contrasteDe(element)).withContext(texte(element)).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
