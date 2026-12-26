import { ApplicationRef } from '@angular/core';
import { TestBed, fakeAsync, flush } from '@angular/core/testing';
import { OverlayContainer } from '@angular/cdk/overlay';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Confirmation, DemandeConfirmation } from './confirmation';

describe('Confirmation', () => {
  let confirmation: Confirmation;
  let conteneur: HTMLElement;

  const DEMANDE: DemandeConfirmation = {
    titre: 'Accepter ce devis ?',
    message: 'Le montant de 25 000 F CFA sera figé.',
    consequences: ['Kartier attendra votre paiement.', 'Le prestataire sera prévenu.'],
    confirmer: 'Accepter le devis',
    ton: 'principal',
  };

  /** Ouvre la boîte puis la rend (le test tourne hors de la zone Angular, qui le ferait dans l'application). */
  const rendre = (): void => {
    flush();
    TestBed.inject(ApplicationRef).tick();
    flush();
  };
  const bouton = (libelle: string): HTMLButtonElement =>
    Array.from(conteneur.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent!.trim() === libelle)!;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [NoopAnimationsModule] });
    confirmation = TestBed.inject(Confirmation);
    conteneur = TestBed.inject(OverlayContainer).getContainerElement();
  });

  afterEach(() => TestBed.inject(OverlayContainer).ngOnDestroy());

  it('présente le titre, le message, les conséquences et un bouton d’action explicite', fakeAsync(() => {
    confirmation.demander(DEMANDE).subscribe();
    rendre();
    expect(conteneur.querySelector('[mat-dialog-title]')?.textContent).toContain('Accepter ce devis ?');
    expect(conteneur.querySelector('.dc__message')?.textContent).toContain('25 000 F CFA sera figé');
    const consequences = Array.from(conteneur.querySelectorAll('.dc__consequences li')).map((li) => li.textContent!.trim());
    expect(consequences).toEqual(['Kartier attendra votre paiement.', 'Le prestataire sera prévenu.']);
    expect(bouton('Accepter le devis')).toBeDefined();
    expect(bouton('Accepter le devis').classList).toContain('k-btn-primary');
    expect(bouton('Annuler')).toBeDefined();
  }));

  it('donne le focus à « Annuler » : la touche Entrée ne confirme pas par mégarde', fakeAsync(() => {
    confirmation.demander(DEMANDE).subscribe();
    rendre();
    expect(document.activeElement).toBe(bouton('Annuler'));
  }));

  it('rend true quand l’utilisateur confirme', fakeAsync(() => {
    let reponse: boolean | undefined;
    confirmation.demander(DEMANDE).subscribe((r) => (reponse = r));
    rendre();
    bouton('Accepter le devis').click();
    flush();
    expect(reponse).toBeTrue();
  }));

  it('rend false quand l’utilisateur annule', fakeAsync(() => {
    let reponse: boolean | undefined;
    confirmation.demander(DEMANDE).subscribe((r) => (reponse = r));
    rendre();
    bouton('Annuler').click();
    flush();
    expect(reponse).toBeFalse();
  }));

  it('rend false quand la boîte est fermée sans réponse (Échap)', fakeAsync(() => {
    let reponse: boolean | undefined;
    confirmation.demander(DEMANDE).subscribe((r) => (reponse = r));
    rendre();
    conteneur.querySelector('mat-dialog-container')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
    flush();
    expect(reponse).toBeFalse();
  }));

  it('présente une action destructive en bouton de danger, sans les conséquences si aucune n’est donnée', fakeAsync(() => {
    confirmation.demander({ titre: 'Annuler la demande ?', message: 'C’est définitif.', confirmer: 'Annuler la demande', ton: 'danger' }).subscribe();
    rendre();
    expect(bouton('Annuler la demande').classList).toContain('dc__confirmer--danger');
    expect(bouton('Annuler la demande').classList).not.toContain('k-btn-primary');
    expect(conteneur.querySelector('.dc__consequences')).toBeNull();
  }));
});
