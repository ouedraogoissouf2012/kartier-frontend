import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { CompteParVue, VueAnnuaire } from '../../domain/models/annuaire.model';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { FiltreAnnuaireComponent } from './filtre-annuaire.component';

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

@Component({
  standalone: true,
  imports: [FiltreAnnuaireComponent],
  template: `
    <app-filtre-annuaire
      [compte]="compte"
      [vue]="vue"
      [recherche]="recherche"
      (vueChange)="vues.push($event)"
      (rechercheChange)="recherches.push($event)"
    ></app-filtre-annuaire>
  `,
})
class HoteComponent {
  compte: CompteParVue = { TOUS: 12, A_EXAMINER: 3, PRESTATAIRES: 5, CLIENTS: 6, ADMINISTRATEURS: 1, DESACTIVES: 2 };
  vue: VueAnnuaire = 'TOUS';
  recherche = '';
  vues: VueAnnuaire[] = [];
  recherches: string[] = [];
}

describe('FiltreAnnuaireComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;

  const boutons = (): HTMLButtonElement[] => Array.from(rendu.querySelectorAll<HTMLButtonElement>('.fa__vue'));
  const bouton = (libelle: string): HTMLButtonElement => boutons().find((b) => lisible(b.textContent).startsWith(libelle))!;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HoteComponent, NoopAnimationsModule] });
    fixture = TestBed.createComponent(HoteComponent);
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => appliquerThemeDeTest(false));

  it('propose les vues dans un groupe nommé, chacune avec son nombre de comptes', () => {
    expect(rendu.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Afficher les comptes');
    expect(boutons().map((b) => lisible(b.textContent))).toEqual([
      'Tous 12', 'Pièces à examiner 3', 'Prestataires 5', 'Clients 6', 'Administrateurs 1', 'Désactivés 2',
    ]);
  });

  it('marque la vue active (aria-pressed) et ne réémet pas un choix déjà fait', () => {
    expect(bouton('Tous').getAttribute('aria-pressed')).toBe('true');
    expect(bouton('Clients').getAttribute('aria-pressed')).toBe('false');
    bouton('Tous').click();
    bouton('Clients').click();
    expect(fixture.componentInstance.vues).toEqual(['CLIENTS']);
  });

  it('signale les pièces à examiner tant qu’il en reste, et rien quand la file est vide', () => {
    expect(bouton('Pièces à examiner').classList).toContain('fa__vue--signalee');
    fixture.componentInstance.compte = { ...fixture.componentInstance.compte, A_EXAMINER: 0 };
    fixture.detectChanges();
    expect(bouton('Pièces à examiner').classList).not.toContain('fa__vue--signalee');
  });

  it('dit que le nombre de pièces à examiner est inconnu tant que les dossiers ne sont pas lus', () => {
    fixture.componentInstance.compte = { ...fixture.componentInstance.compte, A_EXAMINER: null };
    fixture.detectChanges();
    expect(lisible(bouton('Pièces à examiner').textContent)).toBe('Pièces à examiner ?');
    expect(bouton('Pièces à examiner').getAttribute('aria-label')).toBe('Pièces à examiner (nombre inconnu)');
    expect(bouton('Clients').hasAttribute('aria-label')).toBeFalse();
  });

  it('transmet la recherche saisie, et affiche celle reçue', () => {
    const champ = rendu.querySelector<HTMLInputElement>('input[type="search"]')!;
    expect(rendu.querySelector('mat-label')?.textContent?.trim()).toBe('Rechercher un compte');
    expect(rendu.querySelector('mat-hint')?.textContent?.trim()).toBe('Nom, courriel ou téléphone');
    expect(champ.getAttribute('aria-describedby')).toContain(rendu.querySelector('mat-hint')!.id);
    champ.value = 'awa';
    champ.dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.recherches).toEqual(['awa']);
    fixture.componentInstance.recherche = 'koffi';
    fixture.detectChanges();
    expect(champ.value).toBe('koffi');
  });

  for (const sombre of [false, true]) {
    it(`garde les vues lisibles (AA), active comme inactive, en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      for (const b of boutons()) {
        const ratio = contrasteDe(b);
        expect(ratio).withContext(`${lisible(b.textContent)} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
