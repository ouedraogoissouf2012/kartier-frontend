import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AvisRecu } from '../../domain/models/profil-client.model';
import { unAvis } from '../../testing/donnees';
import { AvisRecusComponent } from './avis-recus.component';

@Component({
  standalone: true,
  imports: [AvisRecusComponent],
  template: `<app-avis-recus [avis]="avis"></app-avis-recus>`,
})
class HoteComponent {
  avis: readonly AvisRecu[] = [];
}

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

describe('AvisRecusComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;

  const afficher = (avis: readonly AvisRecu[]): void => {
    fixture.componentInstance.avis = avis;
    fixture.detectChanges();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(HoteComponent);
    rendu = fixture.nativeElement;
  });

  it('sans avis : explique que les avis n’apparaissent qu’une fois révélés (double aveugle)', () => {
    afficher([]);
    expect(lisible(rendu.querySelector('.ar__vide')?.textContent)).toContain('une fois révélé');
    expect(rendu.querySelector('ul')).toBeNull();
  });

  it('liste chaque avis : note (nommée pour les lecteurs d’écran), auteur, date, commentaire', () => {
    afficher([unAvis({ note: 4, evaluateurNom: 'Awa Koné', createdAt: '2026-12-16T09:00:00', commentaire: 'Très accueillant.' })]);
    const etoiles = rendu.querySelector('.ar__etoiles')!;
    expect(etoiles.getAttribute('role')).toBe('img');
    expect(etoiles.getAttribute('aria-label')).toBe('Note : 4 sur 5');
    expect(rendu.querySelectorAll('.ar__etoile--pleine').length).toBe(4);
    expect(lisible(rendu.querySelector('.ar__auteur')?.textContent)).toBe('Awa Koné');
    expect(lisible(rendu.querySelector('.ar__date')?.textContent)).toBe('16/12/2026');
    expect(lisible(rendu.querySelector('.ar__commentaire')?.textContent)).toBe('Très accueillant.');
  });

  it('n’affiche pas de commentaire vide', () => {
    afficher([unAvis({ commentaire: null })]);
    expect(rendu.querySelector('.ar__commentaire')).toBeNull();
  });
});

@Component({
  standalone: true,
  imports: [AvisRecusComponent],
  template: `<app-avis-recus [avis]="avis" vide="Aucun avis révélé pour ce prestataire."></app-avis-recus>`,
})
class HoteAvecMessageComponent {
  avis: readonly AvisRecu[] = [];
}

describe('AvisRecusComponent — message sans avis donné par la page', () => {
  it('affiche le message de la page qui l’utilise (fiche d’un prestataire), à la place du message du profil client', () => {
    const fixture = TestBed.createComponent(HoteAvecMessageComponent);
    fixture.detectChanges();
    const rendu: HTMLElement = fixture.nativeElement;
    expect(lisible(rendu.querySelector('.ar__vide')?.textContent)).toBe('Aucun avis révélé pour ce prestataire.');
  });
});
