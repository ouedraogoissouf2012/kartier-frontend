import { Routes } from '@angular/router';
import { provideDepotsAnalytics } from './data/provide-depots-analytics';
import { HeatmapComponent } from './presentation/pages/heatmap.component';

/**
 * Carte des demandes (#11), montée sous `/dashboard/heatmap` par `loadChildren` : la page, ses ports et Leaflet forment
 * un seul morceau différé. Contrairement aux espaces dont les ports sont liés dans `app.routes.ts` (import statique,
 * donc dans le paquet initial), rien de cette page n'alourdit le chargement de l'application pour les autres usagers.
 * Racine de composition : les ports sont liés ici, sur la route de la page.
 */
export const ROUTES_HEATMAP: Routes = [{ path: '', providers: provideDepotsAnalytics(), component: HeatmapComponent }];
