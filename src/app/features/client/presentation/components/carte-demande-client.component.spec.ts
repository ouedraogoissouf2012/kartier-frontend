import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Rgba, composer, couleurCalculee, couleurCalculeeTexte, ratioContraste } from '../../../../core/theme/testing/contraste';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { DemandeClient } from '../../domain/models/demande-client.model';
import { uneDemandeClient } from '../../testing/donnees';
import { CarteDemandeClientComponent } from './carte-demande-client.component';

@Component({
  standalone: true,
  imports: [CarteDemandeClientComponent],
  template: `
    <app-carte-demande-client
      [demande]="demande"
      [ouverte]="ouverte"
      [annulationEnCours]="annulationEnCours"
      (annuler)="evenements.push('annuler ' + $event.id)"
      (basculer)="evenements.push('basculer ' + $event.id)"
      (evaluer)="evenements.push('evaluer ' + $event.id)"
    ><p class="contenu-projete">Suivi</p></app-carte-demande-client>
  `,
})
class HoteComponent {
  demande: DemandeClient = uneDemandeClient();
  ouverte = false;
  annulationEnCours = false;
  evenements: string[] = [];
}

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

describe('CarteDemandeClientComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;
  let hote: HoteComponent;

  const afficher = (champs: Partial<DemandeClient>): void => {
    hote.demande = uneDemandeClient(champs);
    fixture.detectChanges();
  };
  const annuler = (): HTMLButtonElement | null => rendu.querySelector<HTMLButtonElement>('.cdc__annuler');
  const basculer = (): HTMLButtonElement => rendu.querySelector<HTMLButtonElement>('.cdc__basculer')!;
  const evaluer = (): HTMLButtonElement | null => rendu.querySelector<HTMLButtonElement>('.cdc__evaluer');

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [NoopAnimationsModule] });
    fixture = TestBed.createComponent(HoteComponent);
    hote = fixture.componentInstance;
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => appliquerThemeDeTest(false));

  it('présente la demande : titre (titre de niveau 2), catégorie, prestataire, description, adresse, date d’envoi', () => {
    expect(lisible(rendu.querySelector('h2.cdc__titre')?.textContent)).toBe('Fuite sous l’évier');
    expect(lisible(rendu.querySelector('.cdc__categorie')?.textContent)).toBe('Plomberie');
    expect(lisible(rendu.querySelector('.cdc__prestataire')?.textContent)).toBe('Awa Koné');
    expect(lisible(rendu.querySelector('.cdc__description')?.textContent)).toBe('Fuite importante, intervention rapide souhaitée.');
    expect(lisible(rendu.querySelector('.cdc__adresse')?.textContent)).toContain('Cocody, Angré');
    expect(lisible(rendu.querySelector('.cdc__envoi')?.textContent)).toBe('Envoyée le 20/12/2026 à 10:30');
  });

  it('affiche un statut coloré, nommé pour les lecteurs d’écran', () => {
    const statut = rendu.querySelector('.cdc__statut')!;
    expect(lisible(statut.textContent)).toBe('Statut : En attente');
    expect(statut.classList).toContain('k-chip-ouverte');
    afficher({ statut: 'ANNULEE' });
    expect(lisible(rendu.querySelector('.cdc__statut')?.textContent)).toBe('Statut : Annulée');
    expect(rendu.querySelector('.cdc__statut')?.classList).toContain('k-chip-annulee');
    expect(rendu.querySelector('article')?.classList).toContain('cdc--annulee');
  });

  it('montre la frise du parcours', () => {
    afficher({ statut: 'EN_COURS', updatedAt: '2026-12-21T08:00:00' });
    expect(rendu.querySelectorAll('app-frise-statut li').length).toBe(3);
    expect(rendu.querySelector('app-frise-statut li[aria-current="step"]')?.textContent).toContain('Acceptée');
  });

  it('sans date d’envoi connue, n’affiche pas de date vide', () => {
    afficher({ createdAt: null });
    expect(rendu.querySelector('.cdc__envoi')).toBeNull();
  });

  it('dit quand une demande n’a pas de prestataire désigné, sans détails vides', () => {
    afficher({ prestataireNom: null, description: null, adresse: null });
    expect(lisible(rendu.querySelector('.cdc__prestataire')?.textContent)).toBe('Sans prestataire désigné');
    expect(rendu.querySelector('.cdc__details')).toBeNull();
  });

  it('propose d’annuler une demande ouverte seulement, avec un bouton nommé', () => {
    expect(annuler()?.getAttribute('aria-label')).toBe('Annuler la demande : Fuite sous l’évier');
    annuler()!.click();
    expect(hote.evenements).toEqual(['annuler d1']);
    for (const statut of ['EN_COURS', 'TERMINEE', 'ANNULEE']) {
      afficher({ statut });
      expect(annuler()).withContext(statut).toBeNull();
    }
  });

  it('propose l’évaluation d’une demande terminée seulement, avec un bouton nommé qui ouvre une boîte', () => {
    for (const statut of ['OUVERTE', 'EN_COURS', 'ANNULEE', 'STATUT_FUTUR']) {
      afficher({ statut });
      expect(evaluer()).withContext(statut).toBeNull();
    }
    afficher({ id: 'd3', titre: 'Peinture du salon', statut: 'TERMINEE' });
    expect(lisible(evaluer()?.textContent)).toBe('star_outline Évaluation');
    expect(evaluer()!.getAttribute('aria-label')).toBe('Évaluation : Peinture du salon');
    expect(evaluer()!.getAttribute('aria-haspopup')).toBe('dialog');
    evaluer()!.click();
    expect(hote.evenements).toEqual(['evaluer d3']);
  });

  for (const sombre of [false, true]) {
    it(`garde le libellé « Évaluation » lisible (AA) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      afficher({ statut: 'TERMINEE' });
      expect(contrasteDe(evaluer()!)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('bloque le bouton d’annulation pendant l’appel', () => {
    hote.annulationEnCours = true;
    fixture.detectChanges();
    expect(annuler()!.disabled).toBeTrue();
    expect(rendu.querySelector('article')?.getAttribute('aria-busy')).toBe('true');
  });

  it('déplie et replie le suivi projeté, en l’annonçant (aria-expanded, aria-controls)', () => {
    const zone = rendu.querySelector<HTMLElement>('.cdc__suivi')!;
    expect(basculer().getAttribute('aria-expanded')).toBe('false');
    expect(basculer().getAttribute('aria-controls')).toBe(zone.id);
    expect(zone.hidden).toBeTrue();
    expect(lisible(basculer().textContent)).toContain('Devis et paiement');
    basculer().click();
    expect(hote.evenements).toEqual(['basculer d1']);
    hote.ouverte = true;
    fixture.detectChanges();
    expect(basculer().getAttribute('aria-expanded')).toBe('true');
    expect(zone.hidden).toBeFalse();
    expect(zone.querySelector('.contenu-projete')).not.toBeNull();
    expect(lisible(basculer().textContent)).toContain('Masquer le suivi');
  });

  for (const sombre of [false, true]) {
    it(`souligne la carte de la couleur de son statut et garde le statut lisible (AA), en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      for (const [statut, jeton] of [['OUVERTE', '--k-info'], ['EN_COURS', '--k-primary-500'], ['TERMINEE', '--k-success'], ['ANNULEE', '--k-neutral']]) {
        afficher({ statut });
        const carte = rendu.querySelector<HTMLElement>('article')!;
        expect(getComputedStyle(carte).borderLeftColor).withContext(statut).toBe(couleurCalculeeTexte(`var(${jeton})`));
        const puce = rendu.querySelector<HTMLElement>('.cdc__statut')!;
        const lire = (c: string): Rgba => couleurCalculee(c);
        const fond = composer(lire(getComputedStyle(puce).backgroundColor), composer(lire('var(--k-card)'), lire('var(--k-canvas)')));
        expect(ratioContraste(lire(getComputedStyle(puce).color), fond)).withContext(statut).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
