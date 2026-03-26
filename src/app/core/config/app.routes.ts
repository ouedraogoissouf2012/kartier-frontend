import { Routes } from '@angular/router';
import { adminGuard } from '../auth/admin.guard';
import { prestataireGuard } from '../auth/prestataire.guard';
import { clientGuard } from '../auth/client.guard';

export const routes: Routes = [
  {
    path: 'auth',
    children: [
      {
        path: 'login',
        loadComponent: () =>
          import('../../features/auth/presentation/pages/login.component').then(
            (m) => m.LoginComponent
          ),
      },
      {
        path: 'register',
        loadComponent: () =>
          import('../../features/auth/presentation/pages/register.component').then(
            (m) => m.RegisterComponent
          ),
      },
    ],
  },

  // ── Admin ────────────────────────────────────────────────────────────────
  {
    path: 'dashboard',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('../../features/dashboard/presentation/pages/dashboard.component').then(
        (m) => m.DashboardComponent
      ),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      {
        path: 'home',
        loadComponent: () =>
          import('../../features/dashboard/presentation/pages/dashboard-home.component').then(
            (m) => m.DashboardHomeComponent
          ),
      },
      {
        path: 'users',
        loadComponent: () =>
          import('../../features/users/presentation/pages/users-list.component').then(
            (m) => m.UsersListComponent
          ),
      },
      {
        path: 'services',
        loadComponent: () =>
          import('../../features/users/presentation/pages/services-list.component').then(
            (m) => m.ServicesListComponent
          ),
      },
      {
        path: 'conversations',
        loadComponent: () =>
          import('../../features/dashboard/presentation/pages/conversations.component').then(
            (m) => m.ConversationsComponent
          ),
      },
    ],
  },

  // ── Prestataire ──────────────────────────────────────────────────────────
  {
    path: 'prestataire',
    canActivate: [prestataireGuard],
    loadComponent: () =>
      import('../../features/prestataire/presentation/pages/prestataire-dashboard.component').then(
        (m) => m.PrestataireDashboardComponent
      ),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'profil' },
      {
        path: 'profil',
        loadComponent: () =>
          import('../../features/prestataire/presentation/pages/mon-profil.component').then(
            (m) => m.MonProfilComponent
          ),
      },
      {
        path: 'services',
        loadComponent: () =>
          import('../../features/prestataire/presentation/pages/mes-services.component').then(
            (m) => m.MesServicesComponent
          ),
      },
      {
        path: 'demandes',
        loadComponent: () =>
          import('../../features/prestataire/presentation/pages/demandes-recues.component').then(
            (m) => m.DemandesRecuesComponent
          ),
      },
    ],
  },

  // ── Client ───────────────────────────────────────────────────────────────
  {
    path: 'client',
    canActivate: [clientGuard],
    loadComponent: () =>
      import('../../features/client/presentation/pages/client-dashboard.component').then(
        (m) => m.ClientDashboardComponent
      ),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'recherche' },
      {
        path: 'recherche',
        loadComponent: () =>
          import('../../features/client/presentation/pages/recherche.component').then(
            (m) => m.RechercheComponent
          ),
      },
      {
        path: 'demandes',
        loadComponent: () =>
          import('../../features/client/presentation/pages/mes-demandes-client.component').then(
            (m) => m.MesDemandesClientComponent
          ),
      },
      {
        path: 'profil',
        loadComponent: () =>
          import('../../features/client/presentation/pages/mon-profil-client.component').then(
            (m) => m.MonProfilClientComponent
          ),
      },
    ],
  },

  { path: '', redirectTo: 'auth/login', pathMatch: 'full' },
  { path: '**', redirectTo: 'auth/login' },
];
