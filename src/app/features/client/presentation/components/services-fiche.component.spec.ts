import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { ServiceFiche } from '../../domain/models/fiche-prestataire.model';
import { unServiceFiche } from '../../testing/donnees';
import { ServicesFicheComponent } from './services-fiche.component';

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

@Component({
  standalone: true,
  imports: [ServicesFicheComponent],
  template: `<div class="carte"><app-services-fiche [services]="services"></app-services-fiche></div>`,
  styles: [`.carte { background: var(--k-card); padding: 8px; }`],
})
class HoteComponent {
  services: readonly ServiceFiche[] = [unServiceFiche()];
}

describe('ServicesFicheComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;

  const afficher = (services: readonly ServiceFiche[]): void => {
    fixture.componentInstance.services = services;
    fixture.detectChanges();
  };
  const lignes = (): HTMLElement[] => Array.from(rendu.querySelectorAll<HTMLElement>('.sf__service'));

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HoteComponent] });
    fixture = TestBed.createComponent(HoteComponent);
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => appliquerThemeDeTest(false));

  it('présente chaque service : titre, catégorie, tarif, description et disponibilité', () => {
    const [ligne] = lignes();
    expect(lisible(ligne.querySelector('.sf__titre')?.textContent)).toBe('Réparation de fuites');
    expect(lisible(ligne.querySelector('.sf__detail')?.textContent)).toBe('Plomberie · 5 000 F CFA / h');
    expect(lisible(ligne.querySelector('.sf__description')?.textContent)).toBe('Intervention rapide à domicile.');
    expect(lisible(ligne.querySelector('.sf__dispo')?.textContent)).toBe('Disponible');
    expect(ligne.querySelector('.sf__emoji')?.getAttribute('aria-hidden')).toBe('true');
    expect(ligne.classList).toContain('k-cat-plomberie');
  });

  it('met les services disponibles en premier et dit quand un service est indisponible', () => {
    afficher([
      unServiceFiche({ id: 'a', titre: 'Pose de carrelage', disponible: false }),
      unServiceFiche({ id: 'b', titre: 'Débouchage', disponible: true }),
    ]);
    expect(lignes().map((l) => lisible(l.querySelector('.sf__titre')?.textContent))).toEqual(['Débouchage', 'Pose de carrelage']);
    const indisponible = lignes()[1].querySelector('.sf__dispo')!;
    expect(lisible(indisponible.textContent)).toBe('Indisponible pour le moment');
    expect(indisponible.classList).toContain('sf__dispo--non');
  });

  it('dit « À discuter » sans tarif et n’invente pas de description', () => {
    afficher([unServiceFiche({ tarif: null, description: null })]);
    expect(lisible(lignes()[0].querySelector('.sf__detail')?.textContent)).toBe('Plomberie · À discuter');
    expect(lignes()[0].querySelector('.sf__description')).toBeNull();
  });

  it('affiche une catégorie inconnue sous son code, sans casser la liste', () => {
    afficher([unServiceFiche({ categorie: 'TOITURE' })]);
    expect(lisible(lignes()[0].querySelector('.sf__detail')?.textContent)).toBe('TOITURE · 5 000 F CFA / h');
  });

  it('dit qu’aucun service n’est publié plutôt que d’afficher une liste vide', () => {
    afficher([]);
    expect(rendu.querySelector('ul.sf')).toBeNull();
    expect(lisible(rendu.querySelector('.sf__vide')?.textContent)).toBe('Aucun service publié pour le moment.');
  });

  it('garde des textes lisibles (AA) dans les deux thèmes, disponibilité comprise', () => {
    afficher([unServiceFiche({ id: 'a' }), unServiceFiche({ id: 'b', disponible: false })]);
    for (const sombre of [false, true]) {
      appliquerThemeDeTest(sombre);
      for (const selecteur of ['.sf__titre', '.sf__detail', '.sf__description']) {
        expect(contrasteDe(rendu.querySelector<HTMLElement>(selecteur)!))
          .withContext(`${selecteur}, thème ${sombre ? 'sombre' : 'clair'}`)
          .toBeGreaterThanOrEqual(4.5);
      }
      for (const dispo of Array.from(rendu.querySelectorAll<HTMLElement>('.sf__dispo'))) {
        expect(contrasteDe(dispo)).withContext(`${dispo.textContent}, thème ${sombre ? 'sombre' : 'clair'}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
