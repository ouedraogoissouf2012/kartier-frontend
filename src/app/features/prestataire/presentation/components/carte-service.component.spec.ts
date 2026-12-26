import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { couleurCalculeeTexte } from '../../../../core/theme/testing/contraste';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { ServicePrestataire } from '../../domain/models/profil-prestataire.model';
import { unService } from '../../testing/donnees';
import { CarteServiceComponent, libelleTarif } from './carte-service.component';

@Component({
  standalone: true,
  imports: [CarteServiceComponent],
  template: `<app-carte-service [service]="service"></app-carte-service>`,
})
class HoteComponent {
  service: ServicePrestataire = unService();
}

const lisible = (texte: string): string => texte.replace(/\s+/g, ' ').trim();

describe('libelleTarif', () => {
  it('affiche le tarif horaire en francs CFA', () => {
    expect(lisible(libelleTarif(5000))).toBe('5 000 F CFA / h');
  });

  it('affiche « À discuter » sans tarif', () => {
    expect(libelleTarif(null)).toBe('À discuter');
  });
});

describe('CarteServiceComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;
  const afficher = (service: ServicePrestataire): void => {
    fixture.componentInstance.service = service;
    fixture.detectChanges();
  };
  const carte = (): HTMLElement => rendu.querySelector('.cs')!;

  beforeEach(() => {
    fixture = TestBed.createComponent(HoteComponent);
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  it('affiche le titre, la catégorie, le tarif, la description et la disponibilité', () => {
    afficher(unService({ titre: 'Réparation de fuites', categorie: 'PLOMBERIE', tarif: 5000, disponible: true }));
    expect(lisible(rendu.querySelector('.cs__titre')!.textContent!)).toBe('Réparation de fuites');
    expect(lisible(rendu.querySelector('.cs__categorie')!.textContent!)).toBe('Plomberie');
    expect(lisible(rendu.querySelector('.cs__tarif')!.textContent!)).toBe('5 000 F CFA / h');
    expect(rendu.querySelector('.cs__description')?.textContent).toContain('Intervention rapide');
    expect(lisible(rendu.querySelector('.cs__dispo')!.textContent!)).toBe('Disponible');
  });

  it('signale un service indisponible et omet une description absente', () => {
    afficher(unService({ disponible: false, description: null }));
    expect(lisible(rendu.querySelector('.cs__dispo')!.textContent!)).toBe('Indisponible');
    expect(rendu.querySelector('.cs__dispo')?.classList).toContain('cs__dispo--non');
    expect(rendu.querySelector('.cs__description')).toBeNull();
  });

  it('porte la couleur de sa catégorie (classe du design system), qui change avec le thème', () => {
    afficher(unService({ categorie: 'JARDINAGE' }));
    expect(carte().classList).toContain('k-cat-jardinage');
    const puce = rendu.querySelector('.cs__categorie')!;
    expect(puce.classList).toContain('k-chip');
    expect(puce.classList).toContain('k-chip-categorie');
    appliquerThemeDeTest(false);
    expect(getComputedStyle(carte()).borderTopColor).toBe(couleurCalculeeTexte('var(--k-categorie-jardinage)'));
    appliquerThemeDeTest(true);
    expect(getComputedStyle(carte()).borderTopColor).toBe(couleurCalculeeTexte('var(--k-categorie-jardinage)'));
    expect(getComputedStyle(puce).color).toBe(couleurCalculeeTexte('var(--k-categorie-jardinage)'));
  });

  it('deux catégories différentes donnent deux couleurs différentes', () => {
    afficher(unService({ categorie: 'PLOMBERIE' }));
    const plomberie = getComputedStyle(carte()).borderTopColor;
    afficher(unService({ categorie: 'CUISINE' }));
    expect(getComputedStyle(carte()).borderTopColor).not.toBe(plomberie);
  });

  it('reste lisible pour une catégorie inconnue : code brut et couleur neutre', () => {
    afficher(unService({ categorie: 'MACONNERIE' }));
    expect(lisible(rendu.querySelector('.cs__categorie')!.textContent!)).toBe('MACONNERIE');
    expect(carte().classList).toContain('k-cat-autre');
  });
});
