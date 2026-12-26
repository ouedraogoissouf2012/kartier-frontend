import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HORLOGE } from '../../../../core/temps/horloge';
import { Confirmation } from '../../../../shared/confirmation/confirmation';
import { ConfirmationFactice } from '../../../../shared/testing/confirmation-factice';
import { DemandeClient } from '../../domain/models/demande-client.model';
import {
  DEMANDES_CLIENT_REPOSITORY,
  DEVIS_REPOSITORY,
  SEQUESTRE_REPOSITORY,
} from '../../domain/repositories/client.repositories';
import { DemandesClientRepositoryFactice, DevisRepositoryFactice, SequestreRepositoryFactice } from '../../testing/depots-factices';
import { uneDemandeClient } from '../../testing/donnees';
import { MesDemandesClientComponent } from './mes-demandes-client.component';

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

describe('MesDemandesClientComponent', () => {
  let fixture: ComponentFixture<MesDemandesClientComponent>;
  let rendu: HTMLElement;
  let depot: DemandesClientRepositoryFactice;
  let devisDepot: DevisRepositoryFactice;
  let sequestreDepot: SequestreRepositoryFactice;
  let confirmation: ConfirmationFactice;
  let snackBar: jasmine.SpyObj<MatSnackBar>;

  const LISTE: readonly DemandeClient[] = [
    uneDemandeClient({ id: 'd1', titre: 'Fuite sous l’évier', statut: 'OUVERTE' }),
    uneDemandeClient({ id: 'd2', titre: 'Prise grillée', categorie: 'ELECTRICITE', statut: 'EN_COURS', updatedAt: '2026-12-21T08:00:00' }),
    uneDemandeClient({ id: 'd3', titre: 'Peinture du salon', categorie: 'PEINTURE', statut: 'TERMINEE', updatedAt: '2026-12-22T08:00:00' }),
    uneDemandeClient({ id: 'd4', titre: 'Déménagement studio', categorie: 'DEMENAGEMENT', statut: 'ANNULEE', updatedAt: '2026-12-19T08:00:00' }),
  ];

  const charger = (demandes: readonly DemandeClient[]): void => {
    depot.mesDemandesAppels.repondre(demandes);
    fixture.detectChanges();
  };
  const titres = (): string[] => Array.from(rendu.querySelectorAll('h2.cdc__titre')).map((t) => lisible(t.textContent));
  const carte = (titre: string): HTMLElement =>
    Array.from(rendu.querySelectorAll<HTMLElement>('app-carte-demande-client')).find((c) => c.querySelector('h2')?.textContent?.includes(titre))!;
  const annuler = (titre: string): HTMLButtonElement => rendu.querySelector<HTMLButtonElement>(`button[aria-label="Annuler la demande : ${titre}"]`)!;
  const confirmer = (reponse: boolean): void => {
    confirmation.demandes.repondre(reponse);
    fixture.detectChanges();
  };

  beforeEach(() => {
    depot = new DemandesClientRepositoryFactice();
    devisDepot = new DevisRepositoryFactice();
    sequestreDepot = new SequestreRepositoryFactice();
    confirmation = new ConfirmationFactice();
    snackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);
    TestBed.configureTestingModule({
      imports: [MesDemandesClientComponent, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        { provide: DEMANDES_CLIENT_REPOSITORY, useValue: depot },
        { provide: DEVIS_REPOSITORY, useValue: devisDepot },
        { provide: SEQUESTRE_REPOSITORY, useValue: sequestreDepot },
        { provide: Confirmation, useValue: confirmation },
        { provide: HORLOGE, useValue: () => new Date(2026, 11, 26, 10, 0, 0) },
      ],
    }).overrideComponent(MesDemandesClientComponent, { add: { providers: [{ provide: MatSnackBar, useValue: snackBar }] } });
    fixture = TestBed.createComponent(MesDemandesClientComponent);
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  describe('chargement, vide, erreur', () => {
    it('demande la liste à l’ouverture et annonce le chargement', () => {
      expect(depot.mesDemandesAppels.nombre).toBe(1);
      expect(lisible(rendu.querySelector('[role="status"]')?.textContent)).toContain('Chargement de vos demandes');
    });

    it('distingue une liste vide (invitation à chercher un prestataire) d’un échec', () => {
      charger([]);
      expect(lisible(rendu.querySelector('.md__vide-titre')?.textContent)).toBe('Aucune demande pour l’instant');
      expect(rendu.querySelector('.md__vide a')?.getAttribute('href')).toBe('/client/recherche');
      expect(rendu.querySelector('[role="alert"]')).toBeNull();
    });

    it('affiche l’échec avec son message et permet de réessayer', () => {
      depot.mesDemandesAppels.echouer(new HttpErrorResponse({ status: 0 }));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('[role="alert"]')?.textContent)).toContain('Serveur injoignable');
      expect(rendu.querySelector('.md__vide')).toBeNull();
      rendu.querySelector<HTMLButtonElement>('.md__reessayer')!.click();
      expect(depot.mesDemandesAppels.nombre).toBe(2);
      charger(LISTE);
      expect(titres().length).toBe(4);
    });

    it('propose toujours d’envoyer une nouvelle demande', () => {
      expect(rendu.querySelector('.md__nouvelle')?.getAttribute('href')).toBe('/client/recherche');
    });
  });

  describe('liste', () => {
    beforeEach(() => charger(LISTE));

    it('affiche les demandes dans l’ordre du serveur, avec leur statut coloré', () => {
      expect(titres()).toEqual(['Fuite sous l’évier', 'Prise grillée', 'Peinture du salon', 'Déménagement studio']);
      const statuts = Array.from(rendu.querySelectorAll('.cdc__statut')).map((s) => lisible(s.textContent).replace('Statut : ', ''));
      expect(statuts).toEqual(['En attente', 'En cours', 'Terminée', 'Annulée']);
    });

    it('déplie le suivi d’une demande (devis et paiement chargés à ce moment-là), puis le replie', () => {
      expect(rendu.querySelector('app-suivi-demande')).toBeNull();
      carte('Prise grillée').querySelector<HTMLButtonElement>('.cdc__basculer')!.click();
      fixture.detectChanges();
      expect(rendu.querySelectorAll('app-suivi-demande').length).toBe(1);
      expect(devisDepot.devisDeAppels.parametres()).toEqual(['d2']);
      expect(sequestreDepot.sequestreDeAppels.parametres()).toEqual(['d2']);
      carte('Peinture du salon').querySelector<HTMLButtonElement>('.cdc__basculer')!.click();
      fixture.detectChanges();
      expect(rendu.querySelectorAll('app-suivi-demande').length).toBe(2);
      carte('Prise grillée').querySelector<HTMLButtonElement>('.cdc__basculer')!.click();
      fixture.detectChanges();
      expect(rendu.querySelectorAll('app-suivi-demande').length).toBe(1);
      expect(carte('Prise grillée').querySelector('app-suivi-demande')).toBeNull();
    });
  });

  describe('annulation', () => {
    beforeEach(() => charger(LISTE));

    it('demande une confirmation destructive et n’annule rien si le client renonce', () => {
      annuler('Fuite sous l’évier').click();
      const [demande] = confirmation.demandes.parametres();
      expect(demande.titre).toBe('Annuler cette demande ?');
      expect(demande.message).toBe('« Fuite sous l’évier » sera annulée définitivement.');
      expect(demande.consequences).toEqual(['Le prestataire sera prévenu de l’annulation.']);
      expect(demande.ton).toBe('danger');
      confirmer(false);
      expect(depot.annulerAppels.nombre).toBe(0);
    });

    it('annule après confirmation et affiche la demande telle que le serveur l’a enregistrée', () => {
      annuler('Fuite sous l’évier').click();
      confirmer(true);
      expect(depot.annulerAppels.parametres()).toEqual(['d1']);
      expect(annuler('Fuite sous l’évier').disabled).toBeTrue();
      depot.annulerAppels.repondre({ ...LISTE[0], statut: 'ANNULEE', updatedAt: '2026-12-26T10:00:00' });
      fixture.detectChanges();
      expect(lisible(carte('Fuite sous l’évier').querySelector('.cdc__statut')?.textContent)).toContain('Annulée');
      expect(annuler('Fuite sous l’évier')).toBeNull();
      expect(snackBar.open).toHaveBeenCalledWith('Demande annulée', 'OK', jasmine.any(Object));
    });

    it('réponse sans horodatages (backend) : garde la date d’envoi affichée et relit la liste pour dater l’annulation', () => {
      annuler('Fuite sous l’évier').click();
      confirmer(true);
      depot.annulerAppels.repondre({ ...LISTE[0], statut: 'ANNULEE', createdAt: null, updatedAt: null });
      fixture.detectChanges();
      const envoi = (): string => lisible(carte('Fuite sous l’évier').querySelector('.cdc__envoi')?.textContent);
      expect(envoi()).toBe('Envoyée le 20/12/2026 à 10:30');
      expect(lisible(carte('Fuite sous l’évier').querySelector('.cdc__statut')?.textContent)).toContain('Annulée');
      expect(depot.mesDemandesAppels.nombre).toBe(2);
      expect(titres().length).toBe(4);
      charger([{ ...LISTE[0], statut: 'ANNULEE', updatedAt: '2026-12-26T10:00:00' }, ...LISTE.slice(1)]);
      const annulee = carte('Fuite sous l’évier').querySelector('app-frise-statut li[aria-current="step"]');
      expect(lisible(annulee?.querySelector('time')?.textContent)).toBe('26/12/2026');
    });

    it('réponse complète : pas de relecture inutile', () => {
      annuler('Fuite sous l’évier').click();
      confirmer(true);
      depot.annulerAppels.repondre({ ...LISTE[0], statut: 'ANNULEE', updatedAt: '2026-12-26T10:00:00' });
      expect(depot.mesDemandesAppels.nombre).toBe(1);
    });

    it('n’envoie pas deux fois la même annulation', () => {
      annuler('Fuite sous l’évier').click();
      confirmer(true);
      fixture.componentInstance.annuler(LISTE[0]);
      expect(confirmation.demandes.nombre).toBe(1);
      expect(depot.annulerAppels.nombre).toBe(1);
    });

    it('sur un conflit (409 : le prestataire a répondu entre-temps), montre son message et recharge sans masquer la liste', () => {
      annuler('Fuite sous l’évier').click();
      confirmer(true);
      depot.annulerAppels.echouer(new HttpErrorResponse({
        status: 409, error: { status: 409, message: 'Transition de EN_COURS vers ANNULEE non autorisée' },
      }));
      fixture.detectChanges();
      expect(snackBar.open).toHaveBeenCalledWith('Transition de EN_COURS vers ANNULEE non autorisée', 'OK', jasmine.any(Object));
      expect(depot.mesDemandesAppels.nombre).toBe(2);
      expect(titres().length).toBe(4);
      expect(annuler('Fuite sous l’évier').disabled).toBeFalse();
      charger([{ ...LISTE[0], statut: 'EN_COURS' }]);
      expect(lisible(rendu.querySelector('.cdc__statut')?.textContent)).toContain('En cours');
    });

    it('sur une autre erreur, libère la demande sans recharger', () => {
      annuler('Fuite sous l’évier').click();
      confirmer(true);
      depot.annulerAppels.echouer(new HttpErrorResponse({ status: 500 }));
      fixture.detectChanges();
      expect(snackBar.open).toHaveBeenCalledWith('L’annulation n’a pas abouti. Réessayez.', 'OK', jasmine.any(Object));
      expect(depot.mesDemandesAppels.nombre).toBe(1);
      expect(annuler('Fuite sous l’évier').disabled).toBeFalse();
    });

    it('le suivi déplié suit la demande annulée (plus d’acceptation de devis possible)', () => {
      carte('Fuite sous l’évier').querySelector<HTMLButtonElement>('.cdc__basculer')!.click();
      fixture.detectChanges();
      annuler('Fuite sous l’évier').click();
      confirmer(true);
      depot.annulerAppels.repondre({ ...LISTE[0], statut: 'ANNULEE', updatedAt: '2026-12-26T10:00:00' });
      fixture.detectChanges();
      devisDepot.devisDeAppels.repondre([]);
      sequestreDepot.sequestreDeAppels.repondre(null);
      fixture.detectChanges();
      expect(lisible(carte('Fuite sous l’évier').querySelector('app-journal-suivi')?.textContent)).toContain('Demande annulée');
    });
  });
});
