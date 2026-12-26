import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HORLOGE } from '../../../../core/temps/horloge';
import { Confirmation } from '../../../../shared/confirmation/confirmation';
import { ConfirmationFactice } from '../../../../shared/testing/confirmation-factice';
import { DemandeClient } from '../../domain/models/demande-client.model';
import { DEVIS_REPOSITORY, SEQUESTRE_REPOSITORY } from '../../domain/repositories/client.repositories';
import { DevisRepositoryFactice, SequestreRepositoryFactice } from '../../testing/depots-factices';
import { unDevis, unSequestre, uneDemandeClient } from '../../testing/donnees';
import { SuiviDemandeComponent } from './suivi-demande.component';

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

describe('SuiviDemandeComponent', () => {
  let fixture: ComponentFixture<SuiviDemandeComponent>;
  let rendu: HTMLElement;
  let devisDepot: DevisRepositoryFactice;
  let sequestreDepot: SequestreRepositoryFactice;
  let confirmation: ConfirmationFactice;
  let snackBar: jasmine.SpyObj<MatSnackBar>;
  let maintenant: Date;

  const DEMANDE = uneDemandeClient({ id: 'd1', statut: 'EN_COURS', createdAt: '2026-12-20T10:30:00', updatedAt: '2026-12-21T08:00:00' });
  const DEVIS = unDevis({ id: 'v1', montantXof: 25000, statut: 'PROPOSE', proposeLe: '2026-12-21T09:00:00', expireLe: '2027-01-20T09:00:00' });

  const ouvrir = (demande: DemandeClient = DEMANDE): void => {
    fixture = TestBed.createComponent(SuiviDemandeComponent);
    fixture.componentRef.setInput('demande', demande);
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  };
  const charger = (devis = [DEVIS], sequestre: ReturnType<typeof unSequestre> | null = null): void => {
    devisDepot.devisDeAppels.repondre(devis);
    sequestreDepot.sequestreDeAppels.repondre(sequestre);
    fixture.detectChanges();
  };
  const bouton = (libelle: string): HTMLButtonElement | null =>
    Array.from(rendu.querySelectorAll<HTMLButtonElement>('button')).find((b) => lisible(b.textContent).endsWith(libelle)) ?? null;
  const confirmer = (reponse: boolean): void => {
    confirmation.demandes.repondre(reponse);
    fixture.detectChanges();
  };

  beforeEach(() => {
    devisDepot = new DevisRepositoryFactice();
    sequestreDepot = new SequestreRepositoryFactice();
    confirmation = new ConfirmationFactice();
    snackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);
    maintenant = new Date(2026, 11, 26, 10, 0, 0);
    TestBed.configureTestingModule({
      imports: [SuiviDemandeComponent, NoopAnimationsModule],
      providers: [
        { provide: DEVIS_REPOSITORY, useValue: devisDepot },
        { provide: SEQUESTRE_REPOSITORY, useValue: sequestreDepot },
        { provide: Confirmation, useValue: confirmation },
        { provide: HORLOGE, useValue: () => maintenant },
      ],
    }).overrideComponent(SuiviDemandeComponent, { add: { providers: [{ provide: MatSnackBar, useValue: snackBar }] } });
  });

  describe('chargement', () => {
    beforeEach(() => ouvrir());

    it('charge les devis et le paiement de la demande à l’ouverture, en annonçant l’attente', () => {
      expect(devisDepot.devisDeAppels.parametres()).toEqual(['d1']);
      expect(sequestreDepot.sequestreDeAppels.parametres()).toEqual(['d1']);
      const attentes = Array.from(rendu.querySelectorAll('[role="status"]')).map((e) => lisible(e.textContent));
      expect(attentes).toEqual(['Chargement des devis…', 'Chargement du paiement…']);
      expect(rendu.querySelector('app-journal-suivi')).toBeNull();
    });

    it('sans devis ni séquestre : le dit, et montre l’historique daté', () => {
      charger([], null);
      const vides = Array.from(rendu.querySelectorAll('.sd__vide')).map((e) => lisible(e.textContent));
      expect(vides).toEqual([
        'Aucun devis pour l’instant. Le prestataire chiffrera votre demande ici.',
        'Aucun paiement n’est attendu tant que vous n’avez pas accepté de devis.',
      ]);
      const journal = Array.from(rendu.querySelectorAll('app-journal-suivi .js__libelle')).map((e) => lisible(e.textContent));
      expect(journal).toEqual(['Demande envoyée', 'Demande acceptée par le prestataire']);
    });

    it('n’affiche l’historique qu’une fois devis et paiement connus (sinon il serait incomplet)', () => {
      devisDepot.devisDeAppels.repondre([DEVIS]);
      fixture.detectChanges();
      expect(rendu.querySelector('app-journal-suivi')).toBeNull();
      sequestreDepot.sequestreDeAppels.repondre(null);
      fixture.detectChanges();
      expect(rendu.querySelector('app-journal-suivi')).not.toBeNull();
    });

    it('distingue l’échec de chaque bloc et permet de réessayer chacun', () => {
      devisDepot.devisDeAppels.echouer(new HttpErrorResponse({ status: 500 }));
      sequestreDepot.sequestreDeAppels.echouer(new HttpErrorResponse({ status: 403, error: { message: 'Accès refusé' } }));
      fixture.detectChanges();
      const alertes = Array.from(rendu.querySelectorAll('[role="alert"] p')).map((e) => lisible(e.textContent));
      expect(alertes).toEqual(['Impossible de charger les devis.', 'Accès refusé']);
      rendu.querySelector<HTMLButtonElement>('.sd__reessayer-devis')!.click();
      rendu.querySelector<HTMLButtonElement>('.sd__reessayer-sequestre')!.click();
      expect(devisDepot.devisDeAppels.nombre).toBe(2);
      expect(sequestreDepot.sequestreDeAppels.nombre).toBe(2);
    });

    it('note que la date d’acceptation d’une demande terminée n’est pas conservée', () => {
      fixture.componentRef.setInput('demande', { ...DEMANDE, statut: 'TERMINEE' });
      charger([], null);
      expect(lisible(rendu.querySelector('.sd__note')?.textContent)).toContain('date d’acceptation');
    });
  });

  describe('accepter un devis', () => {
    beforeEach(() => {
      ouvrir();
      charger([DEVIS], null);
    });

    it('demande une confirmation explicite avant d’accepter, et n’appelle rien si l’utilisateur renonce', () => {
      bouton('Accepter le devis')!.click();
      expect(confirmation.demandes.nombre).toBe(1);
      const [demande] = confirmation.demandes.parametres();
      expect(demande.titre).toBe('Accepter ce devis ?');
      expect(lisible(demande.message)).toBe('Vous acceptez de payer 25 000 F CFA pour cette demande.');
      expect(demande.consequences).toContain('Le montant est figé : il ne pourra plus changer.');
      expect(demande.confirmer).toBe('Accepter le devis');
      expect(demande.ton).toBe('principal');
      confirmer(false);
      expect(devisDepot.accepterAppels.nombre).toBe(0);
      expect(bouton('Accepter le devis')!.disabled).toBeFalse();
    });

    it('accepte après confirmation, bloque les décisions pendant l’appel, affiche le devis enregistré et relit le paiement', () => {
      bouton('Accepter le devis')!.click();
      confirmer(true);
      expect(devisDepot.accepterAppels.parametres()).toEqual(['v1']);
      expect(bouton('Accepter le devis')!.disabled).toBeTrue();
      expect(bouton('Refuser')!.disabled).toBeTrue();
      fixture.componentInstance.accepter(DEVIS);
      expect(confirmation.demandes.nombre).toBe(1);

      devisDepot.accepterAppels.repondre({ ...DEVIS, statut: 'ACCEPTE', clotureLe: '2026-12-26T10:00:00' });
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('.ld__statut')?.textContent)).toBe('Accepté');
      expect(bouton('Accepter le devis')).toBeNull();
      expect(snackBar.open).toHaveBeenCalledWith('Devis accepté : Kartier attend votre paiement.', 'OK', jasmine.any(Object));
      expect(sequestreDepot.sequestreDeAppels.nombre).toBe(2);
      expect(rendu.querySelector('.sd__attente')?.textContent).toContain('Chargement du paiement');
      sequestreDepot.sequestreDeAppels.repondre(unSequestre({ statut: 'PENDING' }));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('.cq__libelle')?.textContent)).toBe('Paiement attendu');
    });

    it('sur un conflit (409 : devis expiré ou déjà traité), montre le message du serveur et recharge sans masquer', () => {
      bouton('Accepter le devis')!.click();
      confirmer(true);
      devisDepot.accepterAppels.echouer(new HttpErrorResponse({
        status: 409, error: { status: 409, message: 'Ce devis a expiré le 20/01/2027 à 09:00 : demandez-en un nouveau au prestataire' },
      }));
      fixture.detectChanges();
      expect(snackBar.open).toHaveBeenCalledWith(
        'Ce devis a expiré le 20/01/2027 à 09:00 : demandez-en un nouveau au prestataire', 'OK', jasmine.any(Object),
      );
      expect(devisDepot.devisDeAppels.nombre).toBe(2);
      expect(sequestreDepot.sequestreDeAppels.nombre).toBe(2);
      expect(rendu.querySelectorAll('.ld__devis').length).toBe(1);
      expect(bouton('Accepter le devis')!.disabled).toBeFalse();
    });

    it('sur un autre refus (403), montre le message sans recharger', () => {
      bouton('Accepter le devis')!.click();
      confirmer(true);
      devisDepot.accepterAppels.echouer(new HttpErrorResponse({ status: 403, error: { message: 'Seul le client de la demande peut accepter ce devis' } }));
      fixture.detectChanges();
      expect(snackBar.open).toHaveBeenCalledWith('Seul le client de la demande peut accepter ce devis', 'OK', jasmine.any(Object));
      expect(devisDepot.devisDeAppels.nombre).toBe(1);
      expect(sequestreDepot.sequestreDeAppels.nombre).toBe(1);
    });

    it('n’expose pas le message d’une erreur serveur (5xx)', () => {
      bouton('Accepter le devis')!.click();
      confirmer(true);
      devisDepot.accepterAppels.echouer(new HttpErrorResponse({ status: 500, error: { message: 'SQLException' } }));
      expect(snackBar.open).toHaveBeenCalledWith('Le devis n’a pas pu être accepté. Réessayez.', 'OK', jasmine.any(Object));
    });

    it('ne propose plus d’accepter un devis expiré selon l’horloge', () => {
      maintenant = new Date(2027, 0, 20, 9, 0, 0);
      fixture.destroy();
      ouvrir();
      charger([DEVIS], null);
      expect(bouton('Accepter le devis')).toBeNull();
      expect(bouton('Refuser')).not.toBeNull();
    });

    it('suit la demande remplacée par la page : annulée, elle n’accepte plus de devis', () => {
      fixture.componentRef.setInput('demande', { ...DEMANDE, statut: 'ANNULEE' });
      fixture.detectChanges();
      expect(bouton('Accepter le devis')).toBeNull();
      expect(lisible(rendu.querySelector('app-journal-suivi')?.textContent)).toContain('Demande annulée');
    });
  });

  describe('refuser un devis', () => {
    beforeEach(() => {
      ouvrir();
      charger([DEVIS], null);
    });

    it('demande une confirmation destructive, refuse et affiche le devis enregistré', () => {
      bouton('Refuser')!.click();
      const [demande] = confirmation.demandes.parametres();
      expect(demande.ton).toBe('danger');
      expect(demande.confirmer).toBe('Refuser le devis');
      expect(demande.consequences).toEqual(['Le prestataire sera prévenu et pourra vous proposer un autre devis.']);
      confirmer(true);
      expect(devisDepot.refuserAppels.parametres()).toEqual(['v1']);
      devisDepot.refuserAppels.repondre({ ...DEVIS, statut: 'REFUSE', clotureLe: '2026-12-26T10:00:00' });
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('.ld__statut')?.textContent)).toBe('Refusé');
      expect(snackBar.open).toHaveBeenCalledWith('Devis refusé.', 'OK', jasmine.any(Object));
      expect(sequestreDepot.sequestreDeAppels.nombre).toBe(1);
    });
  });

  describe('libérer les fonds', () => {
    const TERMINEE = { ...DEMANDE, statut: 'TERMINEE', prestataireNom: 'Awa Koné' };
    const DETENU = unSequestre({ statut: 'HELD', etatLitige: 'LIBRE', montantXof: 25000, encaisseLe: '2026-12-22T10:00:00' });

    beforeEach(() => {
      ouvrir(TERMINEE);
      charger([{ ...DEVIS, statut: 'ACCEPTE', clotureLe: '2026-12-21T10:00:00' }], DETENU);
    });

    it('demande une confirmation qui dit le montant, le bénéficiaire et le caractère définitif', () => {
      bouton('Libérer les fonds')!.click();
      const [demande] = confirmation.demandes.parametres();
      expect(lisible(demande.message)).toBe('25 000 F CFA seront versés à Awa Koné.');
      expect(demande.consequences!.join(' ')).toContain('définitif');
      expect(demande.ton).toBe('principal');
      confirmer(false);
      expect(sequestreDepot.libererAppels.nombre).toBe(0);
    });

    it('libère après confirmation et affiche le séquestre renvoyé par le serveur', () => {
      bouton('Libérer les fonds')!.click();
      confirmer(true);
      expect(sequestreDepot.libererAppels.parametres()).toEqual(['d1']);
      expect(bouton('Libérer les fonds')!.disabled).toBeTrue();
      fixture.componentInstance.liberer(DETENU);
      expect(confirmation.demandes.nombre).toBe(1);
      sequestreDepot.libererAppels.repondre({
        ...DETENU, statut: 'RELEASED', motifCloture: 'CONFIRMATION_CLIENT', closLe: '2026-12-26T10:00:00',
        partPrestataireXof: 25000, partClientXof: 0, reglement: 'A_TRANSMETTRE',
      });
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('.cq__libelle')?.textContent)).toBe('Versé au prestataire');
      expect(bouton('Libérer les fonds')).toBeNull();
      expect(snackBar.open).toHaveBeenCalledWith('Fonds libérés : le prestataire va être payé.', 'OK', jasmine.any(Object));
      expect(lisible(rendu.querySelector('app-journal-suivi')?.textContent)).toContain('Fonds versés au prestataire');
    });

    it('sur un conflit (409 : litige ouvert entre-temps), montre le message et relit le séquestre', () => {
      bouton('Libérer les fonds')!.click();
      confirmer(true);
      sequestreDepot.libererAppels.echouer(new HttpErrorResponse({
        status: 409, error: { message: 'Un litige est en cours sur cette demande : les fonds restent bloqués jusqu’à sa résolution' },
      }));
      fixture.detectChanges();
      expect(snackBar.open).toHaveBeenCalledWith(
        'Un litige est en cours sur cette demande : les fonds restent bloqués jusqu’à sa résolution', 'OK', jasmine.any(Object),
      );
      expect(sequestreDepot.sequestreDeAppels.nombre).toBe(2);
      expect(rendu.querySelector('app-carte-sequestre')).not.toBeNull();
      expect(bouton('Libérer les fonds')!.disabled).toBeFalse();
    });
  });
});
