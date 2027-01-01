import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { HttpConfiancePrestataireRepository } from '../../features/prestataire/data/repositories/http-confiance-prestataire.repository';
import { HttpDemandesRecuesRepository } from '../../features/prestataire/data/repositories/http-demandes-recues.repository';
import { HttpProfilPrestataireRepository } from '../../features/prestataire/data/repositories/http-profil-prestataire.repository';
import { HttpServicesPrestataireRepository } from '../../features/prestataire/data/repositories/http-services-prestataire.repository';
import { HttpVerificationIdentiteRepository } from '../../features/prestataire/data/repositories/http-verification-identite.repository';
import { PreparateurPieceNavigateur } from '../../features/prestataire/data/services/preparateur-piece-navigateur';
import {
  CONFIANCE_PRESTATAIRE_REPOSITORY,
  DEMANDES_RECUES_REPOSITORY,
  PREPARATEUR_PIECE,
  PROFIL_PRESTATAIRE_REPOSITORY,
  SERVICES_PRESTATAIRE_REPOSITORY,
  VERIFICATION_IDENTITE_REPOSITORY,
} from '../../features/prestataire/domain/repositories/prestataire.repositories';
import { VerificationIdentiteComponent } from '../../features/prestataire/presentation/pages/verification-identite.component';
import { HttpDemandesClientRepository } from '../../features/client/data/repositories/http-demandes-client.repository';
import { HttpDevisRepository } from '../../features/client/data/repositories/http-devis.repository';
import { HttpFichesPrestatairesRepository } from '../../features/client/data/repositories/http-fiches-prestataires.repository';
import { HttpProfilClientRepository } from '../../features/client/data/repositories/http-profil-client.repository';
import { HttpRechercheServicesRepository } from '../../features/client/data/repositories/http-recherche-services.repository';
import { HttpSequestreRepository } from '../../features/client/data/repositories/http-sequestre.repository';
import {
  DEMANDES_CLIENT_REPOSITORY,
  DEVIS_REPOSITORY,
  FICHES_PRESTATAIRES_REPOSITORY,
  PROFIL_CLIENT_REPOSITORY,
  RECHERCHE_SERVICES_REPOSITORY,
  SEQUESTRE_REPOSITORY,
} from '../../features/client/domain/repositories/client.repositories';
import { FichePrestataireComponent } from '../../features/client/presentation/pages/fiche-prestataire.component';
import { HttpComptesRepository } from '../../features/users/data/repositories/http-comptes.repository';
import { HttpKycAdminRepository } from '../../features/users/data/repositories/http-kyc-admin.repository';
import { HttpProfilsPublicsRepository } from '../../features/users/data/repositories/http-profils-publics.repository';
import { HttpTrustScoresRepository } from '../../features/users/data/repositories/http-trust-scores.repository';
import {
  COMPTES_REPOSITORY,
  KYC_ADMIN_REPOSITORY,
  PROFILS_PUBLICS_REPOSITORY,
  TRUST_SCORES_REPOSITORY,
} from '../../features/users/domain/repositories/utilisateurs.repositories';
import { routes } from './app.routes';
import { HttpNotificationsRepository } from '../../features/notifications/data/repositories/http-notifications.repository';
import { SondageNotifications } from '../../features/notifications/data/services/sondage-notifications';
import { NOTIFICATIONS_REPOSITORY, SIGNAUX_NOTIFICATIONS } from '../../features/notifications/domain/repositories/notifications.repositories';
import { NotificationsComponent } from '../../features/notifications/presentation/pages/notifications.component';

describe('Routes — espace prestataire', () => {
  it('lie les ports de la feature prestataire à leurs implémentations HTTP pour toutes ses pages', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const route = routes.find((r) => r.path === 'prestataire');
    expect(route?.providers).toBeDefined();
    const injecteur = createEnvironmentInjector(route!.providers!, TestBed.inject(EnvironmentInjector));

    expect(injecteur.get(PROFIL_PRESTATAIRE_REPOSITORY)).toBeInstanceOf(HttpProfilPrestataireRepository);
    expect(injecteur.get(CONFIANCE_PRESTATAIRE_REPOSITORY)).toBeInstanceOf(HttpConfiancePrestataireRepository);
    expect(injecteur.get(SERVICES_PRESTATAIRE_REPOSITORY)).toBeInstanceOf(HttpServicesPrestataireRepository);
    expect(injecteur.get(DEMANDES_RECUES_REPOSITORY)).toBeInstanceOf(HttpDemandesRecuesRepository);
    expect(injecteur.get(VERIFICATION_IDENTITE_REPOSITORY)).toBeInstanceOf(HttpVerificationIdentiteRepository);
    expect(injecteur.get(PREPARATEUR_PIECE)).toBeInstanceOf(PreparateurPieceNavigateur);
    injecteur.destroy();
  });

  it('garde les pages prestataire sous la garde de rôle', () => {
    const route = routes.find((r) => r.path === 'prestataire');
    expect(route?.canActivate?.length).toBe(1);
    expect(route?.children?.map((c) => c.path)).toEqual([
      '', 'profil', 'profil/verification-identite', 'services', 'demandes', 'notifications',
    ]);
  });

  it('charge la page de vérification d’identité sous le profil (#9)', async () => {
    const route = routes.find((r) => r.path === 'prestataire')?.children?.find((c) => c.path === 'profil/verification-identite');
    expect(await route?.loadComponent?.()).toBe(VerificationIdentiteComponent);
  });
});

describe('Routes — espace client', () => {
  it('lie les ports de la feature client à leurs implémentations HTTP pour toutes ses pages', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const route = routes.find((r) => r.path === 'client');
    expect(route?.providers).toBeDefined();
    const injecteur = createEnvironmentInjector(route!.providers!, TestBed.inject(EnvironmentInjector));

    expect(injecteur.get(RECHERCHE_SERVICES_REPOSITORY)).toBeInstanceOf(HttpRechercheServicesRepository);
    expect(injecteur.get(DEMANDES_CLIENT_REPOSITORY)).toBeInstanceOf(HttpDemandesClientRepository);
    expect(injecteur.get(DEVIS_REPOSITORY)).toBeInstanceOf(HttpDevisRepository);
    expect(injecteur.get(SEQUESTRE_REPOSITORY)).toBeInstanceOf(HttpSequestreRepository);
    expect(injecteur.get(PROFIL_CLIENT_REPOSITORY)).toBeInstanceOf(HttpProfilClientRepository);
    expect(injecteur.get(FICHES_PRESTATAIRES_REPOSITORY)).toBeInstanceOf(HttpFichesPrestatairesRepository);
    injecteur.destroy();
  });

  it('garde les pages client sous la garde de rôle, sans changer leurs chemins', () => {
    const route = routes.find((r) => r.path === 'client');
    expect(route?.canActivate?.length).toBe(1);
    expect(route?.children?.map((c) => c.path)).toEqual(['', 'recherche', 'prestataires/:id', 'demandes', 'profil', 'notifications']);
  });

  it('ouvre la fiche publique d’un prestataire dans l’espace client (ports liés par la route client)', async () => {
    const route = routes.find((r) => r.path === 'client');
    const fiche = route?.children?.find((c) => c.path === 'prestataires/:id');
    expect(fiche?.loadComponent).toBeDefined();
    const composant = await fiche!.loadComponent!();
    expect(composant).toBe(FichePrestataireComponent);
  });
});

describe('Routes — espace administrateur', () => {
  it("lie les ports de l'administration des utilisateurs à leurs implémentations HTTP pour toutes ses pages", () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const route = routes.find((r) => r.path === 'dashboard');
    expect(route?.providers).toBeDefined();
    const injecteur = createEnvironmentInjector(route!.providers!, TestBed.inject(EnvironmentInjector));

    expect(injecteur.get(COMPTES_REPOSITORY)).toBeInstanceOf(HttpComptesRepository);
    expect(injecteur.get(KYC_ADMIN_REPOSITORY)).toBeInstanceOf(HttpKycAdminRepository);
    expect(injecteur.get(TRUST_SCORES_REPOSITORY)).toBeInstanceOf(HttpTrustScoresRepository);
    expect(injecteur.get(PROFILS_PUBLICS_REPOSITORY)).toBeInstanceOf(HttpProfilsPublicsRepository);
    injecteur.destroy();
  });

  it("garde les pages d'administration sous la garde de rôle, sans changer leurs chemins", () => {
    const route = routes.find((r) => r.path === 'dashboard');
    expect(route?.canActivate?.length).toBe(1);
    expect(route?.children?.map((c) => c.path)).toEqual(['', 'home', 'heatmap', 'cohortes', 'users', 'services', 'conversations', 'notifications']);
  });
});

describe('Routes — centre de notifications (#10)', () => {
  for (const espace of ['client', 'prestataire', 'dashboard']) {
    it(`lie les ports des notifications dans l’espace « ${espace} » (pastille de la coque et page)`, () => {
      TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
      const route = routes.find((r) => r.path === espace);
      const injecteur = createEnvironmentInjector(route!.providers!, TestBed.inject(EnvironmentInjector));

      expect(injecteur.get(NOTIFICATIONS_REPOSITORY)).toBeInstanceOf(HttpNotificationsRepository);
      expect(injecteur.get(SIGNAUX_NOTIFICATIONS)).toBeInstanceOf(SondageNotifications);
      injecteur.destroy();
    });

    it(`ouvre la page des notifications dans l’espace « ${espace} »`, async () => {
      const page = routes.find((r) => r.path === espace)?.children?.find((c) => c.path === 'notifications');
      expect(await page?.loadComponent?.()).toBe(NotificationsComponent);
    });
  }

  it('dit à la page de l’administration de quoi elle préviendra (les litiges) ; les autres espaces gardent le texte du mobile', () => {
    const donnees = (espace: string): unknown =>
      routes.find((r) => r.path === espace)?.children?.find((c) => c.path === 'notifications')?.data;
    expect(donnees('dashboard')).toEqual({ espace: 'administration' });
    expect(donnees('client')).toBeUndefined();
    expect(donnees('prestataire')).toBeUndefined();
  });
});
