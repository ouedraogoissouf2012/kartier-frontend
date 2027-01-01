import { Routes } from '@angular/router';
import { provideDepotCohortes } from './data/provide-depot-cohortes';
import { CohortesComponent } from './presentation/pages/cohortes.component';

/**
 * Rétention des inscrits (#13), montée sous `/dashboard/cohortes` par `loadChildren`, comme la carte des demandes (#11) :
 * la page et son adaptateur forment un morceau différé. Fichier distinct d'`analytics.routes.ts` : un seul fichier de
 * routes pour les deux pages réunirait la page des cohortes et Leaflet (importés statiquement) dans le même morceau.
 * Racine de composition : le port est lié ici, sur la route de la page.
 */
export const ROUTES_COHORTES: Routes = [{ path: '', providers: provideDepotCohortes(), component: CohortesComponent }];
