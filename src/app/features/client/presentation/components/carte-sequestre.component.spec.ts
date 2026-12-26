import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Rgba, composer, couleurCalculee, ratioContraste } from '../../../../core/theme/testing/contraste';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { Sequestre } from '../../domain/models/sequestre.model';
import { unSequestre } from '../../testing/donnees';
import { CarteSequestreComponent } from './carte-sequestre.component';

@Component({
  standalone: true,
  imports: [CarteSequestreComponent],
  template: `
    <app-carte-sequestre
      [sequestre]="sequestre"
      [statutDemande]="statutDemande"
      [liberationEnCours]="liberationEnCours"
      (liberer)="liberations.push($event.id)"
    ></app-carte-sequestre>
  `,
})
class HoteComponent {
  sequestre: Sequestre = unSequestre();
  statutDemande = 'EN_COURS';
  liberationEnCours = false;
  liberations: string[] = [];
}

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

describe('CarteSequestreComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;
  let hote: HoteComponent;

  const afficher = (champs: Partial<Sequestre>, statutDemande = 'EN_COURS'): void => {
    hote.sequestre = unSequestre(champs);
    hote.statutDemande = statutDemande;
    fixture.detectChanges();
  };
  const liberer = (): HTMLButtonElement | null => rendu.querySelector<HTMLButtonElement>('.cq__liberer');
  const infos = (): string[] => Array.from(rendu.querySelectorAll('.cq__info')).map((p) => lisible(p.textContent));

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [NoopAnimationsModule] });
    fixture = TestBed.createComponent(HoteComponent);
    hote = fixture.componentInstance;
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => appliquerThemeDeTest(false));

  it('paiement attendu : le montant du devis accepté, sans prétendre qu’un fonds existe ni proposer de libération', () => {
    expect(lisible(rendu.querySelector('.cq__libelle')?.textContent)).toBe('Paiement attendu');
    expect(lisible(rendu.querySelector('.cq__montant')?.textContent)).toBe('25 000 F CFA');
    expect(lisible(rendu.querySelector('.cq__explication')?.textContent)).toContain('aucun paiement');
    expect(liberer()).toBeNull();
    expect(infos()).toEqual([]);
  });

  it('fonds détenus et prestation terminée sans litige : propose de libérer les fonds', () => {
    afficher({ statut: 'HELD', etatLitige: 'LIBRE', liberationAutomatiqueLe: '2027-01-02T18:00:00' }, 'TERMINEE');
    expect(lisible(rendu.querySelector('.cq__libelle')?.textContent)).toBe('Fonds détenus par Kartier');
    expect(infos()).toEqual(['Sans signalement de votre part, les fonds seront versés au prestataire le 02/01/2027 à 18:00.']);
    liberer()!.click();
    expect(hote.liberations).toEqual(['q1']);
  });

  it('fonds détenus mais prestation en cours : pas de libération', () => {
    afficher({ statut: 'HELD', etatLitige: 'LIBRE' }, 'EN_COURS');
    expect(liberer()).toBeNull();
  });

  it('litige en cours : avertit que les fonds sont bloqués, sans libération', () => {
    afficher({ statut: 'HELD', etatLitige: 'BLOQUE' }, 'TERMINEE');
    expect(lisible(rendu.querySelector('[role="note"]')?.textContent)).toContain('Un litige est en cours');
    expect(liberer()).toBeNull();
  });

  it('bloque le bouton pendant la libération', () => {
    afficher({ statut: 'HELD', etatLitige: 'LIBRE' }, 'TERMINEE');
    hote.liberationEnCours = true;
    fixture.detectChanges();
    expect(liberer()!.disabled).toBeTrue();
    expect(liberer()!.querySelector('mat-spinner')).not.toBeNull();
  });

  it('fonds versés : motif, répartition, ordre transmis (sans garantir l’arrivée des fonds)', () => {
    afficher({
      statut: 'RELEASED', motifCloture: 'CONFIRMATION_CLIENT', partPrestataireXof: 25000, partClientXof: 0,
      reglement: 'TRANSMIS', reglementTransmisLe: '2026-12-23T10:15:00',
    }, 'TERMINEE');
    expect(lisible(rendu.querySelector('.cq__libelle')?.textContent)).toBe('Versé au prestataire');
    expect(lisible(rendu.querySelector('.cq__explication')?.textContent)).toBe('Les fonds ont été attribués au prestataire (sur votre confirmation).');
    expect(Array.from(rendu.querySelectorAll('.cq__parts li')).map((li) => lisible(li.textContent))).toEqual(['Prestataire : 25 000 F CFA']);
    expect(infos()).toEqual([
      'Ordre de versement transmis au prestataire de paiement le 23/12/2026 à 10:15 (la réception des fonds n’est pas encore confirmée).',
    ]);
    expect(liberer()).toBeNull();
  });

  it('ordre de versement en attente de transmission', () => {
    afficher({ statut: 'REFUNDED', motifCloture: 'DEMANDE_ANNULEE', partPrestataireXof: 0, partClientXof: 25000, reglement: 'A_TRANSMETTRE' }, 'ANNULEE');
    expect(infos()).toEqual(['L’ordre de versement attend d’être transmis au prestataire de paiement.']);
    expect(Array.from(rendu.querySelectorAll('.cq__parts li')).map((li) => lisible(li.textContent))).toEqual(['Vous : 25 000 F CFA']);
  });

  for (const sombre of [false, true]) {
    it(`garde ses textes lisibles (AA) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      afficher({ statut: 'HELD', etatLitige: 'BLOQUE', liberationAutomatiqueLe: null }, 'TERMINEE');
      const lire = (c: string): Rgba => couleurCalculee(c);
      const page = composer(lire('var(--k-card)'), lire('var(--k-canvas)'));
      const carte = composer(lire(getComputedStyle(rendu.querySelector('.cq')!).backgroundColor), page);
      for (const selecteur of ['.cq__libelle', '.cq__montant', '.cq__explication']) {
        const couleur = lire(getComputedStyle(rendu.querySelector(selecteur)!).color);
        expect(ratioContraste(couleur, carte)).withContext(selecteur).toBeGreaterThanOrEqual(4.5);
      }
      const alerte = rendu.querySelector<HTMLElement>('.cq__alerte')!;
      const fondAlerte = composer(lire(getComputedStyle(alerte).backgroundColor), carte);
      expect(ratioContraste(lire(getComputedStyle(alerte).color), fondAlerte)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
