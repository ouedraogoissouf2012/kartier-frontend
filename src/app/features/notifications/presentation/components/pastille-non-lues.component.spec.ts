import { ComponentFixture, TestBed } from '@angular/core/testing';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { PastilleNonLuesComponent } from './pastille-non-lues.component';

describe('PastilleNonLuesComponent', () => {
  let fixture: ComponentFixture<PastilleNonLuesComponent>;
  let rendu: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(PastilleNonLuesComponent);
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  function afficher(nombre: number | null): void {
    fixture.componentRef.setInput('nombre', nombre);
    fixture.detectChanges();
  }

  const pastille = (): HTMLElement | null => rendu.querySelector('.pnl__chiffre');

  it('ne montre rien tant que le nombre est inconnu, et ne prend aucune place', () => {
    afficher(null);
    expect(pastille()).toBeNull();
    expect(rendu.textContent?.trim()).toBe('');
    expect(getComputedStyle(rendu).display).toBe('none');
  });

  it('ne montre rien quand tout est lu, et ne prend aucune place', () => {
    afficher(0);
    expect(pastille()).toBeNull();
    expect(getComputedStyle(rendu).display).toBe('none');
    afficher(2);
    expect(getComputedStyle(rendu).display).toBe('inline-flex');
  });

  it('montre le nombre, caché aux lecteurs d’écran (le nom du lien le leur dit)', () => {
    afficher(3);
    expect(pastille()?.textContent?.trim()).toBe('3');
    expect(pastille()?.getAttribute('aria-hidden')).toBe('true');
  });

  it('plafonne l’affichage à 99+', () => {
    afficher(99);
    expect(pastille()?.textContent?.trim()).toBe('99');
    afficher(150);
    expect(pastille()?.textContent?.trim()).toBe('99+');
  });

  it('suit le nombre : apparaît, change, disparaît', () => {
    afficher(1);
    expect(pastille()?.textContent?.trim()).toBe('1');
    afficher(2);
    expect(pastille()?.textContent?.trim()).toBe('2');
    afficher(0);
    expect(pastille()).toBeNull();
  });

  it('n’ajoute au lien aucun texte lu ni élément positionné (rien qui puisse sortir du menu qui défile)', () => {
    afficher(3);
    const lus = Array.from(rendu.querySelectorAll('*')).filter((e) => e.closest('[aria-hidden="true"]') === null);
    expect(lus).toEqual([]);
    expect(getComputedStyle(pastille()!).position).toBe('static');
  });

  it('suit le thème : terracotta foncé et blanc en clair, cyan et encre en sombre (jetons --k-pastille / --k-on-pastille)', () => {
    afficher(7);
    appliquerThemeDeTest(false);
    expect(getComputedStyle(pastille()!).backgroundColor).toBe('rgb(161, 80, 32)');
    expect(getComputedStyle(pastille()!).color).toBe('rgb(255, 255, 255)');
    appliquerThemeDeTest(true);
    expect(getComputedStyle(pastille()!).backgroundColor).toBe('rgb(0, 212, 255)');
    expect(getComputedStyle(pastille()!).color).toBe('rgb(10, 10, 15)');
  });

  for (const sombre of [false, true]) {
    it(`garde le chiffre lisible (AA) sur la pastille en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      afficher(7);
      const ratio = contrasteDe(pastille()!);
      expect(ratio).withContext(`${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
    });
  }
});
