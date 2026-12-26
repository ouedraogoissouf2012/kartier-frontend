import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Route, Routes, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { environment } from '../../../../../environments/environment';
import { routes } from '../../../../core/config/app.routes';
import { ROUTES_COHORTES } from '../../cohortes.routes';
import { HttpCohortesRepository } from '../../data/repositories/http-cohortes.repository';
import { COHORTES_REPOSITORY, HEATMAP_REPOSITORY } from '../../domain/repositories/analytics.repositories';
import { CohortesComponent } from './cohortes.component';

/** La route réelle des cohortes, enfant de l'espace administrateur (`/dashboard/cohortes`). */
function routeCohortes(): Route {
  const route = routes.find((r) => r.path === 'dashboard')?.children?.find((c) => c.path === 'cohortes');
  if (route === undefined) {
    throw new Error('Route « dashboard/cohortes » introuvable.');
  }
  return route;
}

describe('Route des cohortes (#13)', () => {
  it('est une page de l’espace administrateur, donc sous sa garde de rôle', () => {
    const espace = routes.find((r) => r.path === 'dashboard');
    expect(espace?.canActivate?.length).toBe(1);
    expect(espace?.children).toContain(routeCohortes());
  });

  it('charge à la demande ses propres routes : la page, liée à son port (rien dans le paquet initial)', async () => {
    expect(routeCohortes().component).toBeUndefined();
    expect(routeCohortes().loadComponent).toBeUndefined();
    expect(routeCohortes().providers).toBeUndefined();
    expect((await routeCohortes().loadChildren!()) as Routes).toBe(ROUTES_COHORTES);
    expect(ROUTES_COHORTES.length).toBe(1);
    expect(ROUTES_COHORTES[0].path).toBe('');
    expect(ROUTES_COHORTES[0].component).toBe(CohortesComponent);
  });

  it('lie le port des cohortes à son implémentation HTTP, et seulement lui (pas l’adaptateur de la carte)', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const injecteur = createEnvironmentInjector(ROUTES_COHORTES[0].providers!, TestBed.inject(EnvironmentInjector));
    expect(injecteur.get(COHORTES_REPOSITORY)).toBeInstanceOf(HttpCohortesRepository);
    expect(injecteur.get(HEATMAP_REPOSITORY, null)).toBeNull();
    injecteur.destroy();
  });

  it('de bout en bout dans l’application : la route, le port, l’API et la page affichent les cohortes du serveur', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'dashboard', children: [routeCohortes()] }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
      ],
    });
    const harnais = await RouterTestingHarness.create();
    await harnais.navigateByUrl('/dashboard/cohortes');
    const http = TestBed.inject(HttpTestingController);

    const requete = http.expectOne((r) => r.url === `${environment.apiUrl}/admin/analytics/cohorts`);
    expect(requete.request.params.keys()).toEqual([]);
    const mesure = (jalon: string, observableLe: string, actifs: number, taux: number) => ({ jalon, statut: 'MESUREE', observableLe, actifs, taux });
    const vide = (jalon: string, observableLe: string) => ({ jalon, statut: 'SANS_INSCRIT', observableLe, actifs: null, taux: null });
    const dates = ['2026-10-01T00:00:00', '2026-10-31T00:00:00', '2026-11-30T00:00:00'];
    requete.flush({
      depuis: '2026-08',
      jusqua: '2026-08',
      calculeLe: '2026-12-26T10:00:00.5',
      valableJusqua: '2026-12-26T11:00:00.5',
      regles: {
        fenetreActiviteJours: 30,
        jalons: [{ jalon: 'J30', debutJours: 0, finJours: 30 }, { jalon: 'J60', debutJours: 30, finJours: 60 }, { jalon: 'J90', debutJours: 60, finJours: 90 }],
      },
      cohortes: [{
        mois: '2026-08',
        ensemble: { inscrits: 4, retention: [mesure('J30', dates[0], 2, 50), mesure('J60', dates[1], 1, 25), mesure('J90', dates[2], 1, 25)] },
        clients: { inscrits: 4, retention: [mesure('J30', dates[0], 2, 50), mesure('J60', dates[1], 1, 25), mesure('J90', dates[2], 1, 25)] },
        prestataires: { inscrits: 0, retention: [vide('J30', dates[0]), vide('J60', dates[1]), vide('J90', dates[2])] },
      }],
    });
    harnais.detectChanges();

    const rendu = harnais.routeNativeElement!;
    const valeurs = Array.from(rendu.querySelectorAll('app-matrice-retention td .mr__valeur')).map((v) => v.textContent?.replace(/\s/g, ' ').trim());
    expect(valeurs).toEqual(['50,0 %', '25,0 %', '25,0 %']);
    http.verify();
  });
});
