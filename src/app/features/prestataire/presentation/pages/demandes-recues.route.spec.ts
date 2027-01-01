import { ApplicationRef } from '@angular/core';
import { TestBed, fakeAsync, flush } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { REVUES_DEMANDES_REPOSITORY } from '../../../revue/domain/repositories/revue.repositories';
import { uneRevue } from '../../../revue/testing/donnees';
import { RevuesDemandesRepositoryFactice } from '../../../revue/testing/revues-demandes-factice';
import { DEMANDES_RECUES_REPOSITORY } from '../../domain/repositories/prestataire.repositories';
import { DemandesRecuesRepositoryFactice } from '../../testing/depots-factices';
import { uneDemande } from '../../testing/donnees';
import { DemandesRecuesComponent } from './demandes-recues.component';

/**
 * La page dans sa route, avec le vrai MatDialog : le port des revues est lié par la ROUTE (comme
 * `provideDepotsPrestataire()` sur `prestataire`), pas par l'injecteur racine.
 */
describe('DemandesRecuesComponent — évaluation ouverte dans sa route', () => {
  let demandes: DemandesRecuesRepositoryFactice;
  let revues: RevuesDemandesRepositoryFactice;
  let harnais: RouterTestingHarness;

  const rendre = (): void => {
    harnais.detectChanges();
    TestBed.inject(ApplicationRef).tick();
  };

  beforeEach(async () => {
    demandes = new DemandesRecuesRepositoryFactice();
    revues = new RevuesDemandesRepositoryFactice();
    TestBed.configureTestingModule({
      imports: [NoopAnimationsModule],
      providers: [
        provideRouter([{
          path: 'prestataire/demandes',
          providers: [
            { provide: DEMANDES_RECUES_REPOSITORY, useValue: demandes },
            { provide: REVUES_DEMANDES_REPOSITORY, useValue: revues },
          ],
          component: DemandesRecuesComponent,
        }]),
      ],
    });
    harnais = await RouterTestingHarness.create();
    await harnais.navigateByUrl('/prestataire/demandes');
    demandes.listerAppels.repondre([
      uneDemande({ id: 'd1', statut: 'OUVERTE' }),
      uneDemande({ id: 'd3', titre: 'Peinture salon', statut: 'TERMINEE', clientNom: 'Koffi Yao' }),
    ]);
    harnais.detectChanges();
  });

  it('n’offre l’évaluation que sur la demande terminée', () => {
    const boutons = Array.from(harnais.routeNativeElement!.querySelectorAll('button.td__action--evaluer'));
    expect(boutons.map((b) => b.getAttribute('aria-label'))).toEqual(['Évaluation : Peinture salon']);
  });

  it('ouvre la boîte d’évaluation, qui lit la revue par le port de la route et nomme le client', fakeAsync(() => {
    harnais.routeNativeElement!.querySelector<HTMLButtonElement>('button[aria-label="Évaluation : Peinture salon"]')!.click();
    rendre();
    const boite = document.querySelector<HTMLElement>('app-boite-revue')!;
    expect(boite).not.toBeNull();
    expect(revues.consulterAppels.parametres()).toEqual(['d3']);
    revues.consulterAppels.repondre(uneRevue({ demandeId: 'd3', role: 'PRESTATAIRE' }));
    rendre();
    expect(boite.querySelector('.br__avec')?.textContent?.trim()).toBe('Prestation avec Koffi Yao');
    expect(boite.querySelector('h3 > span')?.textContent?.trim()).toBe('Notez votre client');
    flush();
  }));
});
