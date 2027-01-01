import { ApplicationRef } from '@angular/core';
import { TestBed, fakeAsync, flush } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { REVUES_DEMANDES_REPOSITORY } from '../../../revue/domain/repositories/revue.repositories';
import { uneRevue } from '../../../revue/testing/donnees';
import { RevuesDemandesRepositoryFactice } from '../../../revue/testing/revues-demandes-factice';
import { DEMANDES_CLIENT_REPOSITORY, DEVIS_REPOSITORY, SEQUESTRE_REPOSITORY } from '../../domain/repositories/client.repositories';
import { DemandesClientRepositoryFactice, DevisRepositoryFactice, SequestreRepositoryFactice } from '../../testing/depots-factices';
import { uneDemandeClient } from '../../testing/donnees';
import { MesDemandesClientComponent } from './mes-demandes-client.component';

/**
 * La page dans sa route, avec le vrai MatDialog : le port des revues est lié par la ROUTE (comme `provideDepotsClient()`
 * sur `client`), pas par l'injecteur racine. Une boîte créée dans l'environnement racine ne le trouverait pas.
 */
describe('MesDemandesClientComponent — évaluation ouverte dans sa route', () => {
  let demandes: DemandesClientRepositoryFactice;
  let revues: RevuesDemandesRepositoryFactice;
  let harnais: RouterTestingHarness;

  const rendre = (): void => {
    harnais.detectChanges();
    // La boîte est attachée à l'application, pas à l'arbre du harnais : sa détection passe par un tick.
    TestBed.inject(ApplicationRef).tick();
  };

  beforeEach(async () => {
    demandes = new DemandesClientRepositoryFactice();
    revues = new RevuesDemandesRepositoryFactice();
    TestBed.configureTestingModule({
      imports: [NoopAnimationsModule],
      providers: [
        provideRouter([{
          path: 'client/demandes',
          providers: [
            { provide: DEMANDES_CLIENT_REPOSITORY, useValue: demandes },
            { provide: DEVIS_REPOSITORY, useValue: new DevisRepositoryFactice() },
            { provide: SEQUESTRE_REPOSITORY, useValue: new SequestreRepositoryFactice() },
            { provide: REVUES_DEMANDES_REPOSITORY, useValue: revues },
          ],
          component: MesDemandesClientComponent,
        }]),
      ],
    });
    harnais = await RouterTestingHarness.create();
    await harnais.navigateByUrl('/client/demandes');
    demandes.mesDemandesAppels.repondre([
      uneDemandeClient({ id: 'd1', titre: 'Fuite sous l’évier', statut: 'EN_COURS' }),
      uneDemandeClient({ id: 'd3', titre: 'Peinture du salon', statut: 'TERMINEE', prestataireNom: 'Awa Koné' }),
    ]);
    harnais.detectChanges();
  });

  // La boîte appartient au MatDialog de la page : détruite avec elle à la fin de chaque test (TestBed).

  it('n’offre l’évaluation que sur la demande terminée', () => {
    const boutons = Array.from(harnais.routeNativeElement!.querySelectorAll('button.cdc__evaluer'));
    expect(boutons.map((b) => b.getAttribute('aria-label'))).toEqual(['Évaluation : Peinture du salon']);
  });

  it('ouvre la boîte d’évaluation, qui lit la revue de cette demande par le port de la route', fakeAsync(() => {
    harnais.routeNativeElement!.querySelector<HTMLButtonElement>('button[aria-label="Évaluation : Peinture du salon"]')!.click();
    rendre();
    const boite = document.querySelector<HTMLElement>('app-boite-revue')!;
    expect(boite).not.toBeNull();
    expect(revues.consulterAppels.parametres()).toEqual(['d3']);
    expect(boite.querySelector('.br__demande')?.textContent?.trim()).toBe('Peinture du salon');

    revues.consulterAppels.repondre(uneRevue({ demandeId: 'd3', role: 'CLIENT' }));
    rendre();
    expect(boite.querySelector('.br__avec')?.textContent?.trim()).toBe('Prestation avec Awa Koné');
    flush();
  }));

  it('rend le focus au bouton « Évaluation » à la fermeture', fakeAsync(() => {
    const bouton = harnais.routeNativeElement!.querySelector<HTMLButtonElement>('button.cdc__evaluer')!;
    bouton.focus();
    bouton.click();
    rendre();
    flush();
    rendre();
    expect(document.activeElement).not.toBe(bouton);
    document.querySelector<HTMLButtonElement>('app-boite-revue button.br__fermer')!.click();
    rendre();
    flush();
    rendre();
    expect(document.activeElement).toBe(bouton);
  }));
});
