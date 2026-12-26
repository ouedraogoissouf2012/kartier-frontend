import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { couleurCalculeeTexte } from '../../../../core/theme/testing/contraste';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { EtapeSuivi, etapesSuivi } from '../../domain/models/demande-client.model';
import { uneDemandeClient } from '../../testing/donnees';
import { FriseStatutComponent } from './frise-statut.component';

@Component({
  standalone: true,
  imports: [FriseStatutComponent],
  template: `<app-frise-statut [etapes]="etapes"></app-frise-statut>`,
})
class HoteComponent {
  etapes: readonly EtapeSuivi[] = [];
}

describe('FriseStatutComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;

  const afficher = (statut: string): void => {
    fixture.componentInstance.etapes = etapesSuivi(
      uneDemandeClient({ statut, createdAt: '2026-12-18T09:00:00', updatedAt: statut === 'OUVERTE' ? '2026-12-18T09:00:00' : '2026-12-19T15:30:00' }),
    );
    fixture.detectChanges();
  };
  const etapes = (): HTMLLIElement[] => Array.from(rendu.querySelectorAll<HTMLLIElement>('li.fs__etape'));
  const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();
  const textes = (): string[] =>
    etapes().map((e) => `${lisible(e.querySelector('.fs__libelle')?.textContent)} | ${lisible(e.querySelector('time')?.textContent) || '-'}`);

  beforeEach(() => {
    fixture = TestBed.createComponent(HoteComponent);
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  it('est une liste ordonnée nommée, dont l’étape courante est annoncée', () => {
    afficher('EN_COURS');
    expect(rendu.querySelector('ol')?.getAttribute('aria-label')).toBe('Étapes de la demande');
    expect(etapes().map((e) => e.getAttribute('aria-current'))).toEqual([null, 'step', null]);
  });

  it('coche les étapes franchies, annonce les étapes à venir, et n’affiche que les dates connues', () => {
    afficher('TERMINEE');
    expect(textes()).toEqual(['Demande envoyée | 18/12/2026', 'Acceptée | -', 'Terminée | 19/12/2026']);
    expect(etapes().every((e) => e.querySelector('mat-icon')?.textContent === 'check')).toBeTrue();
    expect(etapes()[2].querySelector('time')?.getAttribute('datetime')).toBe('2026-12-19T15:30:00');

    afficher('OUVERTE');
    expect(textes()).toEqual(['Demande envoyée | 18/12/2026', 'Acceptée (à venir) | -', 'Terminée (à venir) | -']);
    expect(etapes()[1].querySelector('mat-icon')).toBeNull();
  });

  it('marque une annulation par une croix neutre', () => {
    afficher('ANNULEE');
    expect(etapes().length).toBe(2);
    expect(etapes()[1].classList).toContain('fs__etape--annulee');
    expect(etapes()[1].querySelector('mat-icon')?.textContent).toBe('close');
  });

  for (const sombre of [false, true]) {
    it(`colore les étapes franchies en succès et l’annulation en neutre, en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      afficher('ANNULEE');
      const marque = (i: number): HTMLElement => etapes()[i].querySelector<HTMLElement>('.fs__marque')!;
      expect(getComputedStyle(marque(0)).borderTopColor).toBe(couleurCalculeeTexte('var(--k-success)'));
      expect(getComputedStyle(marque(0)).color).toBe(couleurCalculeeTexte('var(--k-success-text)'));
      expect(getComputedStyle(marque(1)).borderTopColor).toBe(couleurCalculeeTexte('var(--k-neutral)'));
      expect(getComputedStyle(marque(1)).color).toBe(couleurCalculeeTexte('var(--k-neutral-text)'));
      // Le trait qui mène à l'annulation est neutre ; celui entre deux étapes franchies est en succès.
      expect(getComputedStyle(etapes()[1], '::before').backgroundColor).toBe(couleurCalculeeTexte('var(--k-neutral)'));
      afficher('TERMINEE');
      expect(getComputedStyle(etapes()[1], '::before').backgroundColor).toBe(couleurCalculeeTexte('var(--k-success)'));
      expect(getComputedStyle(etapes()[2], '::before').backgroundColor).toBe(couleurCalculeeTexte('var(--k-success)'));
      afficher('OUVERTE');
      expect(getComputedStyle(etapes()[1], '::before').backgroundColor).toBe(couleurCalculeeTexte('var(--k-card-border)'));
    });
  }
});
