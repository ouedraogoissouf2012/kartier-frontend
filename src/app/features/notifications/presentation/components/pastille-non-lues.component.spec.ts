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
  const masque = (): HTMLElement | null => rendu.querySelector('.pnl__masque');

  it('ne montre rien tant que le nombre est inconnu', () => {
    afficher(null);
    expect(pastille()).toBeNull();
    expect(masque()).toBeNull();
    expect(rendu.textContent?.trim()).toBe('');
  });

  it('ne montre rien quand tout est lu', () => {
    afficher(0);
    expect(pastille()).toBeNull();
    expect(masque()).toBeNull();
  });

  it('montre le nombre, caché aux lecteurs d’écran, et complète le nom du lien pour eux', () => {
    afficher(3);
    expect(pastille()?.textContent?.trim()).toBe('3');
    expect(pastille()?.getAttribute('aria-hidden')).toBe('true');
    expect(masque()?.textContent).toBe(', 3 non lues');
    expect(masque()?.getAttribute('aria-hidden')).toBeNull();
  });

  it('plafonne l’affichage à 99+ mais dit le nombre exact', () => {
    afficher(150);
    expect(pastille()?.textContent?.trim()).toBe('99+');
    expect(masque()?.textContent).toBe(', 150 non lues');
  });

  it('suit le nombre : apparaît, change, disparaît', () => {
    afficher(1);
    expect(masque()?.textContent).toBe(', 1 non lue');
    afficher(2);
    expect(pastille()?.textContent?.trim()).toBe('2');
    afficher(0);
    expect(pastille()).toBeNull();
  });

  it('le texte complémentaire est masqué à l’écran, pas aux lecteurs d’écran', () => {
    afficher(3);
    expect(masque()!.offsetParent)
      .withContext('contenu dans la pastille : il suit le défilement du menu au lieu de faire déborder la page')
      .toBe(rendu);
    const style = getComputedStyle(masque()!);
    expect(style.position).toBe('absolute');
    expect(style.width).toBe('1px');
    expect(style.overflow).toBe('hidden');
    expect(style.display).not.toBe('none');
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
