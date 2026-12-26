import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { couleurCalculeeTexte } from '../../../../core/theme/testing/contraste';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { ServiceTrouve } from '../../domain/models/service-trouve.model';
import { unServiceTrouve } from '../../testing/donnees';
import { CarteResultatComponent } from './carte-resultat.component';

@Component({
  standalone: true,
  imports: [CarteResultatComponent],
  template: `<app-carte-resultat [service]="service" (demander)="demandes.push($event)"></app-carte-resultat>`,
})
class HoteComponent {
  service: ServiceTrouve = unServiceTrouve();
  demandes: ServiceTrouve[] = [];
}

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

describe('CarteResultatComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;
  let hote: HoteComponent;

  const afficher = (service: ServiceTrouve): void => {
    hote.service = service;
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(HoteComponent);
    hote = fixture.componentInstance;
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => appliquerThemeDeTest(false));

  it('présente le prestataire, le service, sa catégorie, son tarif et sa distance', () => {
    expect(lisible(rendu.querySelector('.cr__nom')?.textContent)).toBe('Awa Koné');
    expect(lisible(rendu.querySelector('h3.cr__titre')?.textContent)).toBe('Réparation de fuites');
    expect(lisible(rendu.querySelector('.cr__categorie')?.textContent)).toBe('🔧Plomberie');
    expect(lisible(rendu.querySelector('.cr__description')?.textContent)).toBe('Intervention rapide à domicile.');
    expect(lisible(rendu.querySelector('.cr__tarif')?.textContent)).toBe('5 000 F CFA / h');
    const faits = Array.from(rendu.querySelectorAll('.cr__fait')).map(
      (f) => `${lisible(f.querySelector('.cr__masque')?.textContent)} = ${lisible(f.querySelector('dd')?.textContent)}`,
    );
    expect(faits).toEqual(['Tarif = 5 000 F CFA / h', 'Distance = 1,4 km']);
    expect(rendu.querySelector('article')?.getAttribute('aria-labelledby')).toBe('cr-titre-s1');
  });

  it('dit « Compte vérifié par Kartier » seulement pour un compte vérifié', () => {
    expect(lisible(rendu.querySelector('.cr__verifie')?.textContent)).toContain('Compte vérifié par Kartier');
    afficher(unServiceTrouve({ prestataireVerifie: false }));
    expect(rendu.querySelector('.cr__verifie')).toBeNull();
  });

  it('ouvre la fiche publique du prestataire depuis son nom, par un vrai lien', () => {
    const lien = rendu.querySelector<HTMLAnchorElement>('.cr__nom a.cr__lien-fiche')!;
    expect(lien.getAttribute('href')).toBe('/client/prestataires/p1');
    expect(lisible(lien.textContent)).toBe('Awa Koné');
    afficher(unServiceTrouve({ prestataireId: 'p 1/x' }));
    expect(rendu.querySelector('a.cr__lien-fiche')?.getAttribute('href')).toBe('/client/prestataires/p%201%2Fx');
  });

  it('distingue le lien du nom par sa couleur, lisible (AA) dans les deux thèmes', () => {
    for (const sombre of [false, true]) {
      appliquerThemeDeTest(sombre);
      fixture.detectChanges();
      const lien = rendu.querySelector<HTMLElement>('a.cr__lien-fiche')!;
      expect(getComputedStyle(lien).color).toBe(couleurCalculeeTexte('var(--k-on-primary-tint-2)'));
      expect(contrasteDe(lien)).withContext(`thème ${sombre ? 'sombre' : 'clair'}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('montre la photo du prestataire, ou ses initiales', () => {
    expect(lisible(rendu.querySelector('app-avatar')?.textContent)).toBe('AK');
    afficher(unServiceTrouve({ prestatairePhotoUrl: 'data:image/png;base64,iVBORw0KGgo=' }));
    expect(rendu.querySelector('app-avatar img')?.getAttribute('src')).toBe('data:image/png;base64,iVBORw0KGgo=');
  });

  it('sans tarif ni description ni distance : « À discuter », sans ligne vide', () => {
    afficher(unServiceTrouve({ tarif: null, description: null, distanceKm: null }));
    expect(lisible(rendu.querySelector('.cr__tarif')?.textContent)).toBe('À discuter');
    expect(rendu.querySelector('.cr__description')).toBeNull();
    expect(rendu.querySelectorAll('.cr__fait').length).toBe(1);
  });

  it('affiche le score de matching du serveur, et l’explique sur demande', () => {
    expect(lisible(rendu.querySelector('.cr__score')?.textContent)).toBe('Pertinence : 69 / 100');
    expect(lisible(rendu.querySelector('.cr__score .cr__masque')?.textContent)).toBe('Pertinence :');
    const details = rendu.querySelector<HTMLDetailsElement>('details.cr__pourquoi')!;
    expect(details.open).toBeFalse();
    expect(lisible(details.querySelector('summary')?.textContent)).toBe('Pourquoi ce classement ?');
    const lignes = Array.from(details.querySelectorAll('.cr__ligne')).map((l) =>
      ['.cr__ligne-libelle', '.cr__ligne-fait', '.cr__ligne-points'].map((s) => lisible(l.querySelector(s)?.textContent)).join(' | '),
    );
    expect(lignes).toEqual([
      'Proximité | 1,4 km (rayon de 5 km) | 25,2 pts sur 35',
      'Trust Score | 78 / 100 | 19,5 pts sur 25',
      'Disponibilité | 1 demande en cours | 10,0 pts sur 20',
      'Historique avec vous | 2 prestations réussies avec vous | 13,3 pts sur 20',
    ]);
  });

  it('demande à faire une demande pour ce service, avec un bouton nommé', () => {
    const bouton = rendu.querySelector<HTMLButtonElement>('.cr__demander')!;
    expect(bouton.getAttribute('aria-label')).toBe('Faire une demande à Awa Koné : Réparation de fuites');
    bouton.click();
    expect(hote.demandes).toEqual([hote.service]);
  });

  for (const sombre of [false, true]) {
    it(`borde la carte de la couleur de sa catégorie en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      afficher(unServiceTrouve({ categorie: 'CUISINE' }));
      const carte = rendu.querySelector<HTMLElement>('article.cr')!;
      expect(carte.classList).toContain('k-cat-cuisine');
      expect(getComputedStyle(carte).borderTopColor).toBe(couleurCalculeeTexte('var(--k-categorie-cuisine)'));
    });
  }
});
