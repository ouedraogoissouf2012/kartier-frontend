import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Devis } from '../../domain/models/devis.model';
import { unDevis } from '../../testing/donnees';
import { ActionDevisEnCours, ListeDevisComponent } from './liste-devis.component';

@Component({
  standalone: true,
  imports: [ListeDevisComponent],
  template: `
    <app-liste-devis
      [devis]="devis"
      [statutDemande]="statutDemande"
      [maintenant]="maintenant"
      [enCours]="enCours"
      (accepter)="evenements.push('accepter ' + $event.id)"
      (refuser)="evenements.push('refuser ' + $event.id)"
    ></app-liste-devis>
  `,
})
class HoteComponent {
  devis: readonly Devis[] = [];
  statutDemande = 'OUVERTE';
  maintenant = new Date(2026, 11, 26, 10, 0, 0);
  enCours: ActionDevisEnCours | null = null;
  evenements: string[] = [];
}

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

describe('ListeDevisComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;
  let hote: HoteComponent;

  const EN_ATTENTE = unDevis({ id: 'v2', montantXof: 25000, statut: 'PROPOSE', proposeLe: '2026-12-21T09:00:00', expireLe: '2027-01-20T09:00:00' });
  const REMPLACE = unDevis({
    id: 'v1', montantXof: 30000, description: 'Première estimation', statut: 'REMPLACE',
    proposeLe: '2026-12-20T09:00:00', clotureLe: '2026-12-21T09:00:00',
  });

  const afficher = (devis: readonly Devis[], statutDemande = 'OUVERTE'): void => {
    hote.devis = devis;
    hote.statutDemande = statutDemande;
    fixture.detectChanges();
  };
  const items = (): HTMLLIElement[] => Array.from(rendu.querySelectorAll<HTMLLIElement>('li.ld__devis'));
  const bouton = (action: string, montant: string): HTMLButtonElement | null =>
    Array.from(rendu.querySelectorAll<HTMLButtonElement>('button')).find(
      (b) => lisible(b.getAttribute('aria-label')) === `${action} le devis de ${montant}`,
    ) ?? null;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [NoopAnimationsModule] });
    fixture = TestBed.createComponent(HoteComponent);
    hote = fixture.componentInstance;
    rendu = fixture.nativeElement;
  });

  it('présente chaque devis dans l’ordre du serveur : montant, statut, description, dates', () => {
    afficher([EN_ATTENTE, REMPLACE]);
    expect(items().map((i) => lisible(i.querySelector('.ld__montant')?.textContent))).toEqual(['25 000 F CFA', '30 000 F CFA']);
    expect(lisible(items()[0].querySelector('.ld__statut')?.textContent)).toBe('En attente de votre réponse');
    expect(items()[0].querySelector('.ld__statut')?.classList).toContain('k-chip-ouverte');
    expect(lisible(items()[0].querySelector('.ld__dates')?.textContent))
      .toBe('Proposé le 21/12/2026 à 09:00 · valable jusqu’au 20/01/2027 à 09:00');
    expect(lisible(items()[1].querySelector('.ld__description')?.textContent)).toBe('Première estimation');
    expect(lisible(items()[1].querySelector('.ld__dates')?.textContent))
      .toBe('Proposé le 20/12/2026 à 09:00 · remplacé le 21/12/2026 à 09:00');
  });

  it('propose d’accepter et de refuser un devis en attente, avec des boutons nommés', () => {
    afficher([EN_ATTENTE, REMPLACE]);
    bouton('Accepter', '25 000 F CFA')!.click();
    bouton('Refuser', '25 000 F CFA')!.click();
    expect(hote.evenements).toEqual(['accepter v2', 'refuser v2']);
    expect(bouton('Accepter', '30 000 F CFA')).toBeNull();
    expect(bouton('Refuser', '30 000 F CFA')).toBeNull();
    expect(items()[1].querySelector('.ld__actions')).toBeNull();
  });

  it('un devis expiré se refuse encore, mais ne s’accepte plus', () => {
    hote.maintenant = new Date(2027, 0, 20, 9, 0, 0);
    afficher([EN_ATTENTE]);
    expect(lisible(items()[0].querySelector('.ld__statut')?.textContent)).toBe('Expiré');
    expect(lisible(items()[0].querySelector('.ld__dates')?.textContent)).toContain('expiré le 20/01/2027 à 09:00');
    expect(bouton('Accepter', '25 000 F CFA')).toBeNull();
    expect(bouton('Refuser', '25 000 F CFA')).not.toBeNull();
  });

  it('une demande terminée ou annulée n’accepte plus de devis', () => {
    afficher([EN_ATTENTE], 'ANNULEE');
    expect(bouton('Accepter', '25 000 F CFA')).toBeNull();
    expect(bouton('Refuser', '25 000 F CFA')).not.toBeNull();
  });

  it('un devis accepté indique sa date d’acceptation et ne propose plus rien', () => {
    afficher([unDevis({ statut: 'ACCEPTE', clotureLe: '2026-12-22T18:45:00' })]);
    expect(lisible(items()[0].querySelector('.ld__statut')?.textContent)).toBe('Accepté');
    expect(items()[0].querySelector('.ld__statut')?.classList).toContain('k-chip-terminee');
    expect(lisible(items()[0].querySelector('.ld__dates')?.textContent)).toContain('accepté le 22/12/2026 à 18:45');
    expect(rendu.querySelectorAll('button').length).toBe(0);
  });

  it('pendant une décision, bloque tous les boutons et montre l’attente sur l’action choisie', () => {
    const autre = unDevis({ id: 'v3', montantXof: 12000, statut: 'PROPOSE' });
    afficher([EN_ATTENTE, autre]);
    hote.enCours = { devisId: 'v2', action: 'accepter' };
    fixture.detectChanges();
    expect(Array.from(rendu.querySelectorAll<HTMLButtonElement>('button')).every((b) => b.disabled)).toBeTrue();
    expect(bouton('Accepter', '25 000 F CFA')!.querySelector('mat-spinner')).not.toBeNull();
    expect(bouton('Refuser', '25 000 F CFA')!.querySelector('mat-spinner')).toBeNull();
    expect(bouton('Accepter', '12 000 F CFA')!.querySelector('mat-spinner')).toBeNull();
  });
});
