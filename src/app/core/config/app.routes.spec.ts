import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { HttpConfiancePrestataireRepository } from '../../features/prestataire/data/repositories/http-confiance-prestataire.repository';
import { HttpDemandesRecuesRepository } from '../../features/prestataire/data/repositories/http-demandes-recues.repository';
import { HttpProfilPrestataireRepository } from '../../features/prestataire/data/repositories/http-profil-prestataire.repository';
import { HttpServicesPrestataireRepository } from '../../features/prestataire/data/repositories/http-services-prestataire.repository';
import {
  CONFIANCE_PRESTATAIRE_REPOSITORY,
  DEMANDES_RECUES_REPOSITORY,
  PROFIL_PRESTATAIRE_REPOSITORY,
  SERVICES_PRESTATAIRE_REPOSITORY,
} from '../../features/prestataire/domain/repositories/prestataire.repositories';
import { routes } from './app.routes';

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
    injecteur.destroy();
  });

  it('garde les pages prestataire sous la garde de rôle', () => {
    const route = routes.find((r) => r.path === 'prestataire');
    expect(route?.canActivate?.length).toBe(1);
    expect(route?.children?.map((c) => c.path)).toEqual(['', 'profil', 'services', 'demandes', 'notifications']);
  });
});
