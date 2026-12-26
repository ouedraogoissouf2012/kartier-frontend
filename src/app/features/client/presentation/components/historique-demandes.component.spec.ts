import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DemandeClient } from '../../domain/models/demande-client.model';
import { uneDemandeClient } from '../../testing/donnees';
import { HistoriqueDemandesComponent } from './historique-demandes.component';

@Component({
  standalone: true,
  imports: [HistoriqueDemandesComponent],
  template: `<app-historique-demandes [demandes]="demandes"></app-historique-demandes>`,
})
class HoteComponent {
  demandes: readonly DemandeClient[] = [];
}

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

describe('HistoriqueDemandesComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;

  const afficher = (demandes: readonly DemandeClient[]): void => {
    fixture.componentInstance.demandes = demandes;
    fixture.detectChanges();
  };
  const bilan = (): string[] =>
    Array.from(rendu.querySelectorAll('.hd__stat')).map((s) => `${lisible(s.querySelector('dt')?.textContent)} ${lisible(s.querySelector('dd')?.textContent)}`);

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(HoteComponent);
    rendu = fixture.nativeElement;
  });

  it('sans demande : un bilan à zéro et une invitation à chercher un prestataire', () => {
    afficher([]);
    expect(bilan()).toEqual(['Demandes envoyées 0', 'En attente ou en cours 0', 'Terminées 0', 'Annulées 0']);
    expect(lisible(rendu.querySelector('.hd__texte')?.textContent)).toBe('Vous n’avez encore envoyé aucune demande.');
    expect(rendu.querySelector('.hd__lien')?.getAttribute('href')).toBe('/client/recherche');
  });

  it('fait le bilan des demandes et liste les dernières demandes closes, de la plus récente à la plus ancienne', () => {
    afficher([
      uneDemandeClient({ id: 'a', titre: 'Robinet', statut: 'OUVERTE' }),
      uneDemandeClient({ id: 'b', titre: 'Peinture', categorie: 'PEINTURE', statut: 'TERMINEE', updatedAt: '2026-12-10T10:00:00' }),
      uneDemandeClient({ id: 'c', titre: 'Studio', categorie: 'DEMENAGEMENT', statut: 'ANNULEE', updatedAt: '2026-12-15T10:00:00', prestataireNom: null }),
      uneDemandeClient({ id: 'd', titre: 'Prise', categorie: 'ELECTRICITE', statut: 'EN_COURS' }),
    ]);
    expect(bilan()).toEqual(['Demandes envoyées 4', 'En attente ou en cours 2', 'Terminées 1', 'Annulées 1']);
    const lignes = Array.from(rendu.querySelectorAll('.hd__demande')).map((li) =>
      ['.hd__icone', '.hd__titre', '.hd__meta', '.hd__statut'].map((s) => lisible(li.querySelector(s)?.textContent)).join(' | '),
    );
    expect(lignes).toEqual([
      '📦 | Studio | Sans prestataire désigné · le 15/12/2026 | Annulée',
      '🎨 | Peinture | Awa Koné · le 10/12/2026 | Terminée',
    ]);
    expect(rendu.querySelectorAll('.hd__demande')[1].querySelector('.hd__statut')?.classList).toContain('k-chip-terminee');
    expect(rendu.querySelector('.hd__lien')?.getAttribute('href')).toBe('/client/demandes');
  });

  it('dit quand aucune demande n’est encore close', () => {
    afficher([uneDemandeClient({ statut: 'OUVERTE' })]);
    expect(rendu.querySelector('.hd__liste')).toBeNull();
    expect(lisible(rendu.querySelector('.hd__texte')?.textContent)).toBe('Aucune demande terminée ou annulée pour l’instant.');
  });
});
