import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Route, Routes, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { environment } from '../../../../../environments/environment';
import { routes } from '../../../../core/config/app.routes';
import { FOND_DE_CARTE } from '../../../../core/config/fond-de-carte';
import { ROUTES_HEATMAP } from '../../analytics.routes';
import { HttpHeatmapRepository } from '../../data/repositories/http-heatmap.repository';
import { HEATMAP_REPOSITORY } from '../../domain/repositories/analytics.repositories';
import { HeatmapComponent } from './heatmap.component';

/** La route réelle de la carte, enfant de l'espace administrateur (`/dashboard/heatmap`). */
function routeCarte(): Route {
  const route = routes.find((r) => r.path === 'dashboard')?.children?.find((c) => c.path === 'heatmap');
  if (route === undefined) {
    throw new Error('Route « dashboard/heatmap » introuvable.');
  }
  return route;
}

describe('Route de la carte des demandes (#11)', () => {
  it('est une page de l’espace administrateur, donc sous sa garde de rôle', () => {
    const espace = routes.find((r) => r.path === 'dashboard');
    expect(espace?.canActivate?.length).toBe(1);
    expect(espace?.children).toContain(routeCarte());
  });

  it('charge à la demande ses propres routes : la page, liée à ses ports (rien dans le paquet initial)', async () => {
    expect(routeCarte().component).toBeUndefined();
    expect(routeCarte().loadComponent).toBeUndefined();
    expect(routeCarte().providers).toBeUndefined();
    expect((await routeCarte().loadChildren!()) as Routes).toBe(ROUTES_HEATMAP);
    expect(ROUTES_HEATMAP.length).toBe(1);
    expect(ROUTES_HEATMAP[0].path).toBe('');
    expect(ROUTES_HEATMAP[0].component).toBe(HeatmapComponent);
  });

  it('lie le port de la heatmap à son implémentation HTTP', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const injecteur = createEnvironmentInjector(ROUTES_HEATMAP[0].providers!, TestBed.inject(EnvironmentInjector));
    expect(injecteur.get(HEATMAP_REPOSITORY)).toBeInstanceOf(HttpHeatmapRepository);
    injecteur.destroy();
  });

  it('de bout en bout dans l’application : la route, le port, l’API et la page affichent la heatmap du serveur', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'dashboard', children: [routeCarte()] }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: FOND_DE_CARTE, useValue: null },
      ],
    });
    const harnais = await RouterTestingHarness.create();
    await harnais.navigateByUrl('/dashboard/heatmap');
    const http = TestBed.inject(HttpTestingController);

    const requete = http.expectOne((r) => r.url === `${environment.apiUrl}/admin/analytics/heatmap`);
    expect(requete.request.params.get('periode')).toBe('30j');
    requete.flush({
      periode: '30j',
      debut: '2026-11-26T10:00:00',
      calculeLe: '2026-12-26T10:00:00',
      valableJusqua: '2026-12-26T11:00:00',
      regles: { noteSatisfaisante: 4, notesMinimales: 5 },
      couverture: { demandes: 3, rattachees: 3, sansCoordonnees: 0, horsZone: 0 },
      quartiers: [
        {
          quartierId: 'q-yop', nom: 'Yopougon', ville: 'Abidjan', latitude: 5.33, longitude: -4.08, rayonKm: 3,
          demandes: 1, categorieDominante: 'MENAGE', categories: [{ categorie: 'MENAGE', demandes: 1 }],
          satisfaction: { statut: 'NON_CALCULE', taux: null, notes: 0, notesSatisfaisantes: null },
        },
        {
          quartierId: 'q-ang', nom: 'Angré', ville: 'Abidjan', latitude: 5.395, longitude: -3.989, rayonKm: 2,
          demandes: 2, categorieDominante: 'PLOMBERIE', categories: [{ categorie: 'PLOMBERIE', demandes: 2 }],
          satisfaction: { statut: 'CALCULE', taux: 80, notes: 5, notesSatisfaisantes: 4 },
        },
      ],
    });
    harnais.detectChanges();

    const rendu = harnais.routeNativeElement!;
    expect(Array.from(rendu.querySelectorAll('.tq__nom')).map((n) => n.textContent?.trim())).toEqual(['Angré', 'Yopougon']);
    expect(rendu.querySelectorAll('path.cd__zone').length).toBe(2);
    http.verify();
  });
});
