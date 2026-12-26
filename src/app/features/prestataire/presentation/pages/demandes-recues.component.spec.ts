import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatSnackBar } from '@angular/material/snack-bar';
import { DemandeRecue } from '../../domain/models/demande-recue.model';
import { DEMANDES_RECUES_REPOSITORY } from '../../domain/repositories/prestataire.repositories';
import { DemandesRecuesRepositoryFactice } from '../../testing/depots-factices';
import { uneDemande } from '../../testing/donnees';
import { DemandesRecuesComponent } from './demandes-recues.component';

describe('DemandesRecuesComponent', () => {
  let fixture: ComponentFixture<DemandesRecuesComponent>;
  let rendu: HTMLElement;
  let depot: DemandesRecuesRepositoryFactice;
  let snackBar: jasmine.SpyObj<MatSnackBar>;

  const LISTE: readonly DemandeRecue[] = [
    uneDemande({ id: 'd1', titre: 'Fuite sous l’évier', statut: 'OUVERTE' }),
    uneDemande({ id: 'd2', titre: 'Prise grillée', categorie: 'ELECTRICITE', statut: 'EN_COURS' }),
    uneDemande({ id: 'd3', titre: 'Peinture salon', categorie: 'PEINTURE', statut: 'TERMINEE' }),
    uneDemande({ id: 'd4', titre: 'Ménage hebdomadaire', categorie: 'MENAGE', statut: 'ANNULEE' }),
    uneDemande({ id: 'd5', titre: 'Robinet qui goutte', statut: 'OUVERTE' }),
  ];

  const titres = (): string[] =>
    Array.from(rendu.querySelectorAll('tbody .td__titre')).map((t) => t.textContent!.trim());
  const filtre = (libelle: string): HTMLButtonElement =>
    Array.from(rendu.querySelectorAll<HTMLButtonElement>('app-filtre-statut button')).find((b) =>
      b.textContent!.includes(libelle),
    )!;
  const bouton = (titreDemande: string, action: string): HTMLButtonElement =>
    rendu.querySelector<HTMLButtonElement>(`button[aria-label="${action} : ${titreDemande}"]`)!;
  const charger = (demandes: readonly DemandeRecue[]): void => {
    depot.listerAppels.repondre(demandes);
    fixture.detectChanges();
  };

  beforeEach(() => {
    depot = new DemandesRecuesRepositoryFactice();
    snackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);
    TestBed.configureTestingModule({
      imports: [DemandesRecuesComponent, NoopAnimationsModule],
      providers: [{ provide: DEMANDES_RECUES_REPOSITORY, useValue: depot }],
    }).overrideComponent(DemandesRecuesComponent, {
      add: { providers: [{ provide: MatSnackBar, useValue: snackBar }] },
    });
    fixture = TestBed.createComponent(DemandesRecuesComponent);
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  describe('chargement, vide, erreur', () => {
    it('demande la liste à l’ouverture et annonce le chargement', () => {
      expect(depot.listerAppels.nombre).toBe(1);
      expect(rendu.querySelector('[role="status"]')?.textContent).toContain('Chargement des demandes');
      expect(rendu.querySelector('app-tableau-demandes')).toBeNull();
    });

    it('distingue une liste vide (aucune demande reçue) d’un échec', () => {
      charger([]);
      expect(rendu.querySelector('.dr__vide')?.textContent).toContain('Aucune demande reçue');
      expect(rendu.querySelector('[role="alert"]')).toBeNull();
      expect(rendu.querySelector('app-filtre-statut')).toBeNull();
    });

    it("affiche l'échec du chargement avec son message, sans le faire passer pour une liste vide", () => {
      depot.listerAppels.echouer(new HttpErrorResponse({ status: 500 }));
      fixture.detectChanges();
      expect(rendu.querySelector('[role="alert"]')?.textContent).toContain('Impossible de charger vos demandes');
      expect(rendu.querySelector('.dr__vide')).toBeNull();
    });

    it('relance le chargement depuis le message d’échec', () => {
      depot.listerAppels.echouer(new HttpErrorResponse({ status: 0 }));
      fixture.detectChanges();
      expect(rendu.querySelector('[role="alert"]')?.textContent).toContain('Serveur injoignable');
      rendu.querySelector<HTMLButtonElement>('.dr__reessayer')!.click();
      fixture.detectChanges();
      expect(depot.listerAppels.nombre).toBe(2);
      charger(LISTE);
      expect(titres().length).toBe(5);
    });
  });

  describe('tableau et filtre par statut', () => {
    beforeEach(() => charger(LISTE));

    it('affiche toutes les demandes par défaut, dans l’ordre reçu du serveur', () => {
      expect(titres()).toEqual([
        'Fuite sous l’évier', 'Prise grillée', 'Peinture salon', 'Ménage hebdomadaire', 'Robinet qui goutte',
      ]);
      expect(filtre('Toutes').getAttribute('aria-pressed')).toBe('true');
    });

    it('compte les demandes de chaque statut dans le filtre', () => {
      const textes = Array.from(rendu.querySelectorAll('app-filtre-statut button')).map((b) =>
        b.textContent!.replace(/\s+/g, ' ').trim(),
      );
      expect(textes).toEqual(['Toutes 5', 'Ouvertes 2', 'En cours 1', 'Terminées 1', 'Annulées 1']);
    });

    it('ne montre que les demandes du statut choisi', () => {
      filtre('Ouvertes').click();
      fixture.detectChanges();
      expect(titres()).toEqual(['Fuite sous l’évier', 'Robinet qui goutte']);
      expect(filtre('Ouvertes').getAttribute('aria-pressed')).toBe('true');
      filtre('Terminées').click();
      fixture.detectChanges();
      expect(titres()).toEqual(['Peinture salon']);
    });
  });

  describe('filtre sans résultat', () => {
    it('dit quand aucune demande n’a le statut choisi et permet de revenir à toutes', () => {
      charger([uneDemande({ id: 'd1', statut: 'OUVERTE' })]);
      filtre('Annulées').click();
      fixture.detectChanges();
      expect(titres()).toEqual([]);
      expect(rendu.querySelector('.dr__aucune')?.textContent).toContain('Aucune demande « Annulées »');
      rendu.querySelector<HTMLButtonElement>('.dr__voir-toutes')!.click();
      fixture.detectChanges();
      expect(titres().length).toBe(1);
      expect(filtre('Toutes').getAttribute('aria-pressed')).toBe('true');
    });
  });

  describe('actions rapides', () => {
    beforeEach(() => charger(LISTE));

    it('accepter envoie la transition EN_COURS et affiche la demande telle que le serveur l’a enregistrée', () => {
      bouton('Fuite sous l’évier', 'Accepter').click();
      expect(depot.changerStatutAppels.parametres()).toEqual(['d1', 'EN_COURS']);
      depot.changerStatutAppels.repondre({ ...LISTE[0], statut: 'EN_COURS', clientNom: 'Koffi A. (maj serveur)' });
      fixture.detectChanges();
      const ligne = rendu.querySelectorAll('tbody tr')[0];
      expect(ligne.querySelector('.td__c-statut')?.textContent).toContain('En cours');
      expect(ligne.querySelector('.td__c-client')?.textContent).toContain('Koffi A. (maj serveur)');
      expect(snackBar.open).toHaveBeenCalledWith('Demande acceptée', 'OK', jasmine.objectContaining({ duration: 3000 }));
    });

    it('refuser envoie ANNULEE ; marquer terminée envoie TERMINEE', () => {
      bouton('Fuite sous l’évier', 'Refuser').click();
      expect(depot.changerStatutAppels.parametres()).toEqual(['d1', 'ANNULEE']);
      depot.changerStatutAppels.repondre({ ...LISTE[0], statut: 'ANNULEE' });
      fixture.detectChanges();
      expect(snackBar.open).toHaveBeenCalledWith('Demande refusée', 'OK', jasmine.any(Object));

      bouton('Prise grillée', 'Marquer terminée').click();
      expect(depot.changerStatutAppels.parametres()).toEqual(['d2', 'TERMINEE']);
      depot.changerStatutAppels.repondre({ ...LISTE[1], statut: 'TERMINEE' });
      fixture.detectChanges();
      expect(snackBar.open).toHaveBeenCalledWith('Prestation marquée terminée', 'OK', jasmine.any(Object));
      expect(rendu.querySelectorAll('tbody tr')[1].querySelector('.td__c-statut')?.textContent).toContain('Terminée');
    });

    it("n'envoie pas deux fois la même action : les boutons de la demande sont bloqués jusqu'à la réponse", () => {
      bouton('Fuite sous l’évier', 'Accepter').click();
      fixture.detectChanges();
      expect(bouton('Fuite sous l’évier', 'Accepter').disabled).toBeTrue();
      expect(bouton('Fuite sous l’évier', 'Refuser').disabled).toBeTrue();
      bouton('Fuite sous l’évier', 'Refuser').click();
      fixture.componentInstance.executer({ demande: LISTE[0], cible: 'ANNULEE' });
      expect(depot.changerStatutAppels.nombre).toBe(1);
      expect(bouton('Prise grillée', 'Marquer terminée').disabled).toBeFalse();
    });

    it('met à jour les compteurs du filtre après une transition', () => {
      bouton('Fuite sous l’évier', 'Accepter').click();
      depot.changerStatutAppels.repondre({ ...LISTE[0], statut: 'EN_COURS' });
      fixture.detectChanges();
      expect(filtre('Ouvertes').textContent!.replace(/\s+/g, ' ')).toContain('Ouvertes 1');
      expect(filtre('En cours').textContent!.replace(/\s+/g, ' ')).toContain('En cours 2');
    });

    it('sur un refus du serveur (409 : la demande a changé entre-temps), montre son message et recharge la liste sans la masquer', () => {
      bouton('Fuite sous l’évier', 'Accepter').click();
      depot.changerStatutAppels.echouer(new HttpErrorResponse({
        status: 409, error: { status: 409, message: 'La demande a été annulée par le client.' },
      }));
      fixture.detectChanges();
      expect(snackBar.open).toHaveBeenCalledWith('La demande a été annulée par le client.', 'OK', jasmine.any(Object));
      expect(depot.listerAppels.nombre).toBe(2);
      expect(titres().length).toBe(5);
      expect(bouton('Fuite sous l’évier', 'Accepter').disabled).toBeFalse();
      charger([{ ...LISTE[0], statut: 'ANNULEE' }]);
      expect(rendu.querySelector('tbody tr .td__c-statut')?.textContent).toContain('Annulée');
    });

    it('sur une autre erreur, libère la demande, affiche un message et ne recharge pas', () => {
      bouton('Fuite sous l’évier', 'Accepter').click();
      depot.changerStatutAppels.echouer(new HttpErrorResponse({ status: 500 }));
      fixture.detectChanges();
      expect(snackBar.open).toHaveBeenCalledWith("L'action n'a pas abouti. Réessayez.", 'OK', jasmine.any(Object));
      expect(depot.listerAppels.nombre).toBe(1);
      expect(bouton('Fuite sous l’évier', 'Accepter').disabled).toBeFalse();
      expect(rendu.querySelector('tbody tr .td__c-statut')?.textContent).toContain('Ouverte');
    });
  });
});
