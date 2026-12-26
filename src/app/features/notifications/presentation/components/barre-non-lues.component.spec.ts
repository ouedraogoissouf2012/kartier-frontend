import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { anneauxFocusVisible } from '../../../../core/theme/testing/anneau-focus';
import { couleurCalculee, ratioContraste } from '../../../../core/theme/testing/contraste';
import { contrasteDe, fondEffectif } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { BarreNonLuesComponent } from './barre-non-lues.component';

describe('BarreNonLuesComponent', () => {
  let fixture: ComponentFixture<BarreNonLuesComponent>;
  let rendu: HTMLElement;
  let demandes: number;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [BarreNonLuesComponent, NoopAnimationsModule] });
    fixture = TestBed.createComponent(BarreNonLuesComponent);
    rendu = fixture.nativeElement;
    demandes = 0;
    fixture.componentInstance.toutMarquerLu.subscribe(() => demandes++);
  });

  afterEach(() => appliquerThemeDeTest(false));

  function afficher(nonLues: number, indisponible = false, marquageEnCours = false): void {
    fixture.componentRef.setInput('nonLues', nonLues);
    fixture.componentRef.setInput('indisponible', indisponible);
    fixture.componentRef.setInput('marquageEnCours', marquageEnCours);
    fixture.detectChanges();
  }

  const bouton = (): HTMLButtonElement => rendu.querySelector('button.bnl__action')!;

  it('dit le nombre de non lues, accordé', () => {
    afficher(1);
    expect(rendu.querySelector('.bnl__nombre')?.textContent?.trim()).toBe('1 non lue');
    afficher(4);
    expect(rendu.querySelector('.bnl__nombre')?.textContent?.trim()).toBe('4 non lues');
  });

  it('propose « Tout marquer comme lu », qui demande le marquage', () => {
    afficher(2);
    expect(bouton().textContent).toContain('Tout marquer comme lu');
    expect(bouton().getAttribute('aria-disabled')).not.toBe('true');
    bouton().click();
    expect(demandes).toBe(1);
  });

  it('indisponible (opération en cours) : l’action est désactivée mais garde le focus, et un clic n’envoie rien', () => {
    afficher(2, true);
    expect(bouton().getAttribute('aria-disabled')).toBe('true');
    expect(bouton().disabled).withContext('pas de [disabled] : le bouton focalisé ne perd pas le focus').toBeFalse();
    bouton().click();
    expect(demandes).toBe(0);
  });

  it('montre la progression du marquage à la place de l’icône', () => {
    afficher(2, true, true);
    expect(bouton().querySelector('mat-progress-spinner, mat-spinner')).not.toBeNull();
    expect(bouton().querySelector('mat-icon')).toBeNull();
    afficher(2);
    expect(bouton().querySelector('mat-progress-spinner, mat-spinner')).toBeNull();
    expect(bouton().querySelector('mat-icon')?.textContent?.trim()).toBe('done_all');
  });

  for (const sombre of [false, true]) {
    it(`montre un anneau de focus net au clavier (≥ 3:1 sur le fond) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      afficher(3);
      const anneau = anneauxFocusVisible(bouton()).map((a) => /^2px solid (var\(--k-[a-z0-9-]+\))$/.exec(a)).find((m) => m !== null);
      expect(anneau).withContext(JSON.stringify(anneauxFocusVisible(bouton()))).toBeDefined();
      const ratio = ratioContraste(couleurCalculee(anneau![1]), fondEffectif(rendu));
      expect(ratio).withContext(`${anneau![1]} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(3);
    });

    it(`reste lisible (AA) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      afficher(3);
      for (const element of [rendu.querySelector<HTMLElement>('.bnl__nombre')!, bouton()]) {
        const ratio = contrasteDe(element);
        expect(ratio).withContext(`${element.className} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
