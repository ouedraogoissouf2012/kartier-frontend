import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import {
  COMPTES_REPOSITORY,
  KYC_ADMIN_REPOSITORY,
  PROFILS_PUBLICS_REPOSITORY,
  TRUST_SCORES_REPOSITORY,
} from '../../domain/repositories/utilisateurs.repositories';
import {
  ComptesRepositoryFactice,
  KycAdminRepositoryFactice,
  ProfilsPublicsRepositoryFactice,
  TrustScoresRepositoryFactice,
} from '../../testing/depots-factices';
import { unCompte, unDossierKyc } from '../../testing/donnees';
import { UsersListComponent } from './users-list.component';

/**
 * La page dans sa route, avec le vrai MatDialog : les ports sont liés par la ROUTE (comme `provideDepotsUtilisateurs()`
 * sur `dashboard`), pas par l'injecteur racine. Une boîte créée dans l'environnement racine ne les trouverait pas
 * (NullInjectorError constaté sur le vrai build, invisible aux tests qui fournissent les ports à la racine).
 */
describe('UsersListComponent — boîtes ouvertes dans sa route', () => {
  let comptes: ComptesRepositoryFactice;
  let kyc: KycAdminRepositoryFactice;
  let profils: ProfilsPublicsRepositoryFactice;
  let harnais: RouterTestingHarness;

  const awa = unCompte({ id: 'p1', nom: 'Awa Koné', role: 'PRESTATAIRE' });

  beforeEach(async () => {
    comptes = new ComptesRepositoryFactice();
    kyc = new KycAdminRepositoryFactice();
    profils = new ProfilsPublicsRepositoryFactice();
    TestBed.configureTestingModule({
      imports: [NoopAnimationsModule],
      providers: [
        provideRouter([{
          path: 'users',
          providers: [
            { provide: COMPTES_REPOSITORY, useValue: comptes },
            { provide: KYC_ADMIN_REPOSITORY, useValue: kyc },
            { provide: TRUST_SCORES_REPOSITORY, useValue: new TrustScoresRepositoryFactice() },
            { provide: PROFILS_PUBLICS_REPOSITORY, useValue: profils },
          ],
          component: UsersListComponent,
        }]),
      ],
    });
    harnais = await RouterTestingHarness.create();
    await harnais.navigateByUrl('/users');
    comptes.listerAppels.repondre([awa]);
    kyc.dossiersAppels.repondre([unDossierKyc({ prestataireId: 'p1', statut: 'PENDING' })]);
    harnais.detectChanges();
  });

  // Les boîtes appartiennent au MatDialog de la page : détruites avec elle à la fin de chaque test (TestBed).

  const cliquer = (libelle: string): void => {
    harnais.routeNativeElement!.querySelector<HTMLButtonElement>(`button[aria-label="${libelle}"]`)!.click();
    harnais.detectChanges();
    // La boîte est attachée à l'application, pas à l'arbre du harnais : sa première détection passe par un tick.
    TestBed.inject(ApplicationRef).tick();
  };

  it('ouvre l’examen d’une pièce, qui lit la pièce par le port de la route', () => {
    cliquer('Examiner la pièce d’identité de Awa Koné');
    expect(document.querySelector('app-examen-kyc')).not.toBeNull();
    expect(kyc.pieceAppels.parametres()).toEqual(['p1']);
  });

  it('ouvre le profil public, qui le lit par le port de la route', () => {
    cliquer('Voir le profil public de Awa Koné');
    expect(document.querySelector('app-profil-public')).not.toBeNull();
    expect(profils.profilAppels.parametres()).toEqual(['p1']);
  });
});
