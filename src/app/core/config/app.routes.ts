import { Routes } from '@angular/router';
import { adminGuard } from '../auth/admin.guard';
import { prestataireGuard } from '../auth/prestataire.guard';
import { clientGuard } from '../auth/client.guard';
import { provideDepotsPrestataire } from '../../features/prestataire/data/provide-depots-prestataire';
import { provideDepotsClient } from '../../features/client/data/provide-depots-client';
import { provideDepotsUtilisateurs } from '../../features/users/data/provide-depots-utilisateurs';
import { provideNotifications } from '../../features/notifications/data/provide-notifications';
import { ESPACE_ADMINISTRATION } from '../../features/notifications/presentation/libelles-notifications';

export const routes: Routes = [
  // ── Routes publiques ──────────────────────────────────────────────────────
  { path: '', redirectTo: '/explorer', pathMatch: 'full' },

  {
    path: 'explorer',
    loadComponent: () =>
      import('../../features/public/presentation/pages/explorer.component').then(
        m => m.ExplorerComponent
      ),
  },

  {
    path: 'auth/login',
    loadComponent: () =>
      import('../../features/auth/presentation/pages/login.component').then(
        m => m.LoginComponent
      ),
  },
  {
    path: 'auth/register',
    loadComponent: () =>
      import('../../features/auth/presentation/pages/register.component').then(
        m => m.RegisterComponent
      ),
  },

  // ── Espace Admin ──────────────────────────────────────────────────────────
  {
    path: 'dashboard',
    canActivate: [adminGuard],
    // Racine de composition de l'espace administrateur : ses pages dépendent de ports, liés ici à leurs implémentations HTTP.
    // Les notifications (#10) ont leurs ports propres, liés dans chaque espace.
    providers: [...provideDepotsUtilisateurs(), ...provideNotifications()],
    loadComponent: () =>
      import('../../features/dashboard/presentation/pages/dashboard.component').then(
        m => m.DashboardComponent
      ),
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      {
        path: 'home',
        loadComponent: () =>
          import('../../features/dashboard/presentation/pages/dashboard-home.component').then(
            m => m.DashboardHomeComponent
          ),
      },
      {
        // Carte des demandes par quartier (#11) : la page, ses ports (liés par sa propre route) et Leaflet forment un
        // seul morceau chargé à la demande ; rien n'en entre dans le paquet initial.
        path: 'heatmap',
        loadChildren: () =>
          import('../../features/analytics/analytics.routes').then(
            m => m.ROUTES_HEATMAP
          ),
      },
      {
        // Rétention des inscrits par cohorte mensuelle (#13) : morceau différé distinct de celui de la carte (sans Leaflet).
        path: 'cohortes',
        loadChildren: () =>
          import('../../features/analytics/cohortes.routes').then(
            m => m.ROUTES_COHORTES
          ),
      },
      {
        path: 'users',
        loadComponent: () =>
          import('../../features/users/presentation/pages/users-list.component').then(
            m => m.UsersListComponent
          ),
      },
      {
        path: 'services',
        loadComponent: () =>
          import('../../features/users/presentation/pages/services-list.component').then(
            m => m.ServicesListComponent
          ),
      },
      {
        path: 'conversations',
        loadComponent: () =>
          import('../../features/dashboard/presentation/pages/conversations.component').then(
            m => m.ConversationsComponent
          ),
      },
      {
        // Centre de notifications (#10), commun aux trois espaces : ici, les litiges à concilier ou à trancher.
        path: 'notifications',
        data: { espace: ESPACE_ADMINISTRATION },
        loadComponent: () =>
          import('../../features/notifications/presentation/pages/notifications.component').then(
            m => m.NotificationsComponent
          ),
      },
    ],
  },

  // ── Espace Prestataire ────────────────────────────────────────────────────
  {
    path: 'prestataire',
    canActivate: [prestataireGuard],
    // Racine de composition de la feature : ses pages dépendent de ports, liés ici à leurs implémentations HTTP.
    providers: [...provideDepotsPrestataire(), ...provideNotifications()],
    loadComponent: () =>
      import('../../features/prestataire/presentation/pages/prestataire-dashboard.component').then(
        m => m.PrestataireDashboardComponent
      ),
    children: [
      { path: '', redirectTo: 'profil', pathMatch: 'full' },
      {
        path: 'profil',
        loadComponent: () =>
          import('../../features/prestataire/presentation/pages/mon-profil.component').then(
            m => m.MonProfilComponent
          ),
      },
      {
        // Vérification d'identité (#9), ouverte depuis le profil : sous lui, le menu « Mon profil » reste actif.
        path: 'profil/verification-identite',
        loadComponent: () =>
          import('../../features/prestataire/presentation/pages/verification-identite.component').then(
            m => m.VerificationIdentiteComponent
          ),
      },
      {
        path: 'services',
        loadComponent: () =>
          import('../../features/prestataire/presentation/pages/mes-services.component').then(
            m => m.MesServicesComponent
          ),
      },
      {
        path: 'demandes',
        loadComponent: () =>
          import('../../features/prestataire/presentation/pages/demandes-recues.component').then(
            m => m.DemandesRecuesComponent
          ),
      },
      {
        path: 'notifications',
        loadComponent: () =>
          import('../../features/notifications/presentation/pages/notifications.component').then(
            m => m.NotificationsComponent
          ),
      },
    ],
  },

  // ── Espace Client ─────────────────────────────────────────────────────────
  {
    path: 'client',
    canActivate: [clientGuard],
    // Racine de composition de la feature : ses pages dépendent de ports, liés ici à leurs implémentations HTTP.
    providers: [...provideDepotsClient(), ...provideNotifications()],
    loadComponent: () =>
      import('../../features/client/presentation/pages/client-dashboard.component').then(
        m => m.ClientDashboardComponent
      ),
    children: [
      { path: '', redirectTo: 'recherche', pathMatch: 'full' },
      {
        path: 'recherche',
        loadComponent: () =>
          import('../../features/client/presentation/pages/recherche.component').then(
            m => m.RechercheComponent
          ),
      },
      {
        // Fiche publique d'un prestataire, ouverte depuis les résultats de recherche.
        path: 'prestataires/:id',
        loadComponent: () =>
          import('../../features/client/presentation/pages/fiche-prestataire.component').then(
            m => m.FichePrestataireComponent
          ),
      },
      {
        path: 'demandes',
        loadComponent: () =>
          import('../../features/client/presentation/pages/mes-demandes-client.component').then(
            m => m.MesDemandesClientComponent
          ),
      },
      {
        path: 'profil',
        loadComponent: () =>
          import('../../features/client/presentation/pages/mon-profil-client.component').then(
            m => m.MonProfilClientComponent
          ),
      },
      {
        path: 'notifications',
        loadComponent: () =>
          import('../../features/notifications/presentation/pages/notifications.component').then(
            m => m.NotificationsComponent
          ),
      },
    ],
  },

  // ── Fallback ──────────────────────────────────────────────────────────────
  { path: '**', redirectTo: '/explorer', pathMatch: 'full' },
];
