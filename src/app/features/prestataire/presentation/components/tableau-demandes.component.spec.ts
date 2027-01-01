import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { DemandeRecue, StatutCible } from '../../domain/models/demande-recue.model';
import { uneDemande } from '../../testing/donnees';
import { ActionDemande, TableauDemandesComponent } from './tableau-demandes.component';

@Component({
  standalone: true,
  imports: [TableauDemandesComponent],
  template: `
    <app-tableau-demandes [demandes]="demandes" [actionsEnCours]="enCours" (action)="actions.push($event)" (evaluer)="evaluees.push($event)">
    </app-tableau-demandes>
  `,
})
class HoteComponent {
  demandes: readonly DemandeRecue[] = [];
  enCours: ReadonlyMap<string, StatutCible> = new Map();
  actions: ActionDemande[] = [];
  evaluees: DemandeRecue[] = [];
}

describe('TableauDemandesComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;

  const afficher = (demandes: readonly DemandeRecue[], enCours: ReadonlyMap<string, StatutCible> = new Map()): void => {
    fixture.componentInstance.demandes = demandes;
    fixture.componentInstance.enCours = enCours;
    fixture.detectChanges();
  };
  const lignes = (): HTMLTableRowElement[] => Array.from(rendu.querySelectorAll<HTMLTableRowElement>('tbody tr'));
  const boutons = (ligne: HTMLElement): HTMLButtonElement[] => Array.from(ligne.querySelectorAll<HTMLButtonElement>('button'));
  /** Texte visible d'un bouton, sans le nom de ligature de son icône (« check », « close »…). */
  const libelles = (ligne: HTMLElement): string[] =>
    boutons(ligne).map((b) => {
      const copie = b.cloneNode(true) as HTMLElement;
      copie.querySelectorAll('mat-icon, mat-spinner').forEach((e) => e.remove());
      return copie.textContent!.replace(/\s+/g, ' ').trim();
    });
  const lisible = (e: Element | null): string => e?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HoteComponent, NoopAnimationsModule] });
    fixture = TestBed.createComponent(HoteComponent);
    rendu = fixture.nativeElement;
  });

  it('est un vrai tableau : légende, en-têtes de colonnes et rôles explicites (conservés en affichage mobile)', () => {
    afficher([uneDemande()]);
    const tableau = rendu.querySelector('table');
    expect(tableau?.getAttribute('role')).toBe('table');
    expect(lisible(tableau!.querySelector('caption'))).toBe('Demandes reçues');
    const entetes = Array.from(rendu.querySelectorAll('thead th')).map((th) => lisible(th));
    expect(entetes).toEqual(['Demande', 'Client', 'Reçue le', 'Statut', 'Actions']);
    rendu.querySelectorAll('thead th').forEach((th) => expect(th.getAttribute('scope')).toBe('col'));
    expect(lignes()[0].getAttribute('role')).toBe('row');
    lignes()[0].querySelectorAll('td').forEach((td) => expect(td.getAttribute('role')).toBe('cell'));
  });

  it('affiche une ligne par demande : titre, catégorie colorée, description, adresse, client, date et statut', () => {
    afficher([uneDemande({ titre: 'Fuite sous l’évier', categorie: 'ELECTRICITE', clientNom: 'Mariam T.', statut: 'EN_COURS' })]);
    const [ligne] = lignes();
    expect(lisible(ligne.querySelector('.td__titre'))).toBe('Fuite sous l’évier');
    const categorie = ligne.querySelector('.td__categorie')!;
    expect(lisible(categorie)).toBe('Électricité');
    expect(categorie.classList).toContain('k-chip-categorie');
    expect(ligne.classList).toContain('k-cat-electricite');
    expect(lisible(ligne.querySelector('.td__description'))).toContain('Fuite importante');
    expect(lisible(ligne.querySelector('.td__adresse'))).toContain('Cocody, Angré');
    expect(lisible(ligne.querySelector('.td__c-client'))).toBe('Mariam T.');
    expect(lisible(ligne.querySelector('.td__c-date time'))).toBe('20/12/2026 à 10:30');
    expect(ligne.querySelector('.td__c-date time')?.getAttribute('datetime')).toBe('2026-12-20T10:30:00');
    const statut = ligne.querySelector('.td__c-statut .k-chip')!;
    expect(lisible(statut)).toBe('En cours');
    expect(statut.classList).toContain('k-chip-en_cours');
  });

  it("n'affiche ni description ni adresse quand elles sont absentes", () => {
    afficher([uneDemande({ description: null, adresse: null })]);
    expect(rendu.querySelector('.td__description')).toBeNull();
    expect(rendu.querySelector('.td__adresse')).toBeNull();
  });

  it("propose les actions permises par le statut : Accepter/Refuser (ouverte), Marquer terminée (en cours), l'évaluation (terminée), aucune sinon", () => {
    afficher([
      uneDemande({ id: 'o', statut: 'OUVERTE' }),
      uneDemande({ id: 'e', statut: 'EN_COURS' }),
      uneDemande({ id: 't', statut: 'TERMINEE' }),
      uneDemande({ id: 'a', statut: 'ANNULEE' }),
    ]);
    const [ouverte, enCours, terminee, annulee] = lignes();
    expect(libelles(ouverte)).toEqual(['Refuser', 'Accepter']);
    expect(libelles(enCours)).toEqual(['Marquer terminée']);
    expect(libelles(terminee)).toEqual(['Évaluation']);
    expect(boutons(annulee)).toEqual([]);
    // La cellule d'actions n'est masquée (affichage en cartes) que sans aucun bouton.
    expect(terminee.querySelector('.td__c-actions')!.classList).not.toContain('td__c-actions--vide');
    expect(annulee.querySelector('.td__c-actions')!.classList).toContain('td__c-actions--vide');
  });

  it("ouvre l'évaluation d'une demande terminée par un bouton nommé, qui annonce une boîte", () => {
    const demande = uneDemande({ id: 'd9', titre: 'Peinture salon', statut: 'TERMINEE' });
    afficher([demande]);
    const [evaluer] = boutons(lignes()[0]);
    expect(evaluer.getAttribute('aria-label')).toBe('Évaluation : Peinture salon');
    expect(evaluer.getAttribute('aria-haspopup')).toBe('dialog');
    expect(evaluer.classList).toContain('td__action--evaluer');
    evaluer.click();
    expect(fixture.componentInstance.evaluees).toEqual([demande]);
    expect(fixture.componentInstance.actions).toEqual([]);
  });

  for (const sombre of [false, true]) {
    it(`garde le libellé « Évaluation » lisible (AA) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      afficher([uneDemande({ statut: 'TERMINEE' })]);
      expect(contrasteDe(boutons(lignes()[0])[0])).toBeGreaterThanOrEqual(4.5);
      appliquerThemeDeTest(false);
    });
  }

  it("utilise le bouton primaire du design system pour l'action principale (Accepter)", () => {
    afficher([uneDemande({ statut: 'OUVERTE' })]);
    const accepter = boutons(lignes()[0]).find((b) => b.textContent!.includes('Accepter'))!;
    expect(accepter.classList).toContain('k-btn-primary');
  });

  it("nomme chaque bouton avec la demande qu'il vise (plusieurs « Accepter » dans la page)", () => {
    afficher([uneDemande({ titre: 'Prise grillée', statut: 'OUVERTE' })]);
    expect(boutons(lignes()[0]).map((b) => b.getAttribute('aria-label'))).toEqual([
      'Refuser : Prise grillée',
      'Accepter : Prise grillée',
    ]);
  });

  it("émet l'action choisie avec sa demande et le statut visé", () => {
    const demande = uneDemande({ id: 'd7', statut: 'OUVERTE' });
    afficher([demande]);
    boutons(lignes()[0]).find((b) => b.textContent!.includes('Refuser'))!.click();
    expect(fixture.componentInstance.actions).toEqual([{ demande, cible: 'ANNULEE' }]);
  });

  it("bloque les actions d'une demande dont un changement est en cours, et montre lequel", () => {
    afficher(
      [uneDemande({ id: 'd1', statut: 'OUVERTE' }), uneDemande({ id: 'd2', statut: 'OUVERTE' })],
      new Map([['d1', 'EN_COURS']]),
    );
    const [enAttente, libre] = lignes();
    expect(boutons(enAttente).every((b) => b.disabled)).toBeTrue();
    expect(enAttente.getAttribute('aria-busy')).toBe('true');
    const accepter = boutons(enAttente).find((b) => b.textContent!.includes('Accepter'))!;
    expect(accepter.querySelector('mat-spinner')).not.toBeNull();
    expect(boutons(libre).some((b) => b.disabled)).toBeFalse();
    expect(libre.getAttribute('aria-busy')).toBeNull();
  });

  it('montre une catégorie et un statut inconnus sans casser la ligne (code brut, couleurs neutres)', () => {
    afficher([uneDemande({ categorie: 'MACONNERIE', statut: 'EN_LITIGE' as DemandeRecue['statut'] })]);
    const [ligne] = lignes();
    expect(lisible(ligne.querySelector('.td__categorie'))).toBe('MACONNERIE');
    expect(ligne.classList).toContain('k-cat-autre');
    const statut = ligne.querySelector('.td__c-statut .k-chip')!;
    expect(lisible(statut)).toBe('EN_LITIGE');
    expect(statut.classList).toContain('k-chip-annulee');
    expect(boutons(ligne)).toEqual([]);
  });
});
