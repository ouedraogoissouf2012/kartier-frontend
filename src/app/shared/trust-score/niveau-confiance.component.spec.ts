import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { couleurCalculeeTexte } from '../../core/theme/testing/contraste';
import { contrasteDe } from '../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../core/theme/testing/theme-de-test';
import { NiveauConfianceComponent } from './niveau-confiance.component';

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

@Component({
  standalone: true,
  imports: [NiveauConfianceComponent],
  template: `<div class="carte"><app-niveau-confiance [score]="score"></app-niveau-confiance></div>`,
  styles: [`.carte { background: var(--k-card); padding: 8px; }`],
})
class HoteComponent {
  score: number | null = 85;
}

describe('NiveauConfianceComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;

  const afficher = (score: number | null): void => {
    fixture.componentInstance.score = score;
    fixture.detectChanges();
  };
  const puce = (): HTMLElement => rendu.querySelector<HTMLElement>('.nc')!;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HoteComponent] });
    fixture = TestBed.createComponent(HoteComponent);
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => appliquerThemeDeTest(false));

  it('montre le niveau avec sa jauge à trois barres, décorative pour les lecteurs d’écran', () => {
    afficher(85);
    expect(lisible(rendu.querySelector('.nc__libelle')?.textContent)).toBe('Confiance élevée');
    const jauge = rendu.querySelector('.nc svg.nc__barres');
    expect(jauge?.getAttribute('aria-hidden')).toBe('true');
    expect(jauge?.getAttribute('focusable')).toBe('false');
    expect(rendu.querySelector('.nc mat-icon')).toBeNull();
  });

  it('remplit une, deux ou trois barres selon le niveau : lisible sans la couleur', () => {
    for (const [score, pleines] of [[12, 1], [55, 2], [85, 3]] as const) {
      afficher(score);
      const barres = Array.from(rendu.querySelectorAll('.nc__barres .nc__barre'));
      expect(barres.length).withContext(`score ${score}`).toBe(3);
      expect(barres.map((b) => b.classList.contains('nc__barre--pleine')))
        .withContext(`score ${score}`)
        .toEqual([0, 1, 2].map((i) => i < pleines));
    }
  });

  it('dessine les barres pleines dans la couleur du texte, les vides en retrait', () => {
    afficher(55);
    const [pleine, , vide] = Array.from(rendu.querySelectorAll<SVGElement>('.nc__barres .nc__barre'));
    pleine.style.transition = 'none';
    expect(getComputedStyle(pleine).fill).toBe(getComputedStyle(puce()).color);
    expect(Number(getComputedStyle(pleine).opacity)).toBe(1);
    expect(Number(getComputedStyle(vide).opacity)).toBeLessThan(0.5);
  });

  it('donne à chaque niveau sa couleur de statut, et une couleur neutre sans score', () => {
    const attendus: ReadonlyArray<readonly [number | null, string, string]> = [
      [12, 'nc--danger', 'var(--k-danger-strong)'],
      [55, 'nc--attention', 'var(--k-warning-text)'],
      [85, 'nc--succes', 'var(--k-success-text)'],
      [null, 'nc--neutre', 'var(--k-neutral-text)'],
    ];
    for (const sombre of [false, true]) {
      appliquerThemeDeTest(sombre);
      for (const [score, classe, jeton] of attendus) {
        afficher(score);
        expect(puce().classList).withContext(`score ${score}`).toContain(classe);
        expect(getComputedStyle(puce()).color)
          .withContext(`score ${score}, thème ${sombre ? 'sombre' : 'clair'}`)
          .toBe(couleurCalculeeTexte(jeton));
      }
    }
  });

  it('reste lisible (AA, 4,5:1) sur une carte, dans les deux thèmes et pour chaque niveau', () => {
    for (const sombre of [false, true]) {
      appliquerThemeDeTest(sombre);
      for (const score of [12, 55, 85, null]) {
        afficher(score);
        expect(contrasteDe(puce()))
          .withContext(`score ${score}, thème ${sombre ? 'sombre' : 'clair'}`)
          .toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('dit « Pas encore de score » avec un sablier pour un nouveau prestataire', () => {
    afficher(null);
    expect(lisible(puce().querySelector('mat-icon')?.textContent)).toBe('hourglass_empty');
    expect(puce().querySelector('mat-icon')?.getAttribute('aria-hidden')).toBe('true');
    expect(puce().querySelector('svg')).withContext('aucune barre sans score').toBeNull();
    expect(lisible(puce().querySelector('.nc__libelle')?.textContent)).toBe('Pas encore de score');
  });

  it("n'affiche rien pour un score impossible, plutôt qu'un niveau faux", () => {
    afficher(140);
    expect(rendu.querySelector('.nc')).toBeNull();
  });
});
