import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { environment } from '../../../../../environments/environment';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { unTrustScore, unTrustScoreNonCalcule, unTrustScoreVerifie } from '../../../../shared/trust-score/testing/donnees';
import { provideDepotsClient } from '../../data/provide-depots-client';
import { FICHES_PRESTATAIRES_REPOSITORY } from '../../domain/repositories/client.repositories';
import { FichesPrestatairesRepositoryFactice } from '../../testing/depots-factices';
import { unAvis, uneFiche, unServiceFiche } from '../../testing/donnees';
import { FichePrestataireComponent } from './fiche-prestataire.component';

@Component({ standalone: true, template: '' })
class PageVideComponent {}

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

/** Erreur HTTP telle que l'intercepteur la transmet (corps `ErrorResponse` du backend). */
const erreurHttp = (status: number, message: string): HttpErrorResponse =>
  new HttpErrorResponse({ status, error: { status, message, timestamp: '2026-12-26T10:00:00' } });

describe('FichePrestataireComponent — fiche publique d’un prestataire vue par un client', () => {
  let depot: FichesPrestatairesRepositoryFactice;
  let harnais: RouterTestingHarness;
  let rendu: HTMLElement;

  const ouvrir = async (prestataireId: string): Promise<void> => {
    await harnais.navigateByUrl(`/client/prestataires/${prestataireId}`);
    rendu = harnais.routeNativeElement!;
  };
  const rafraichir = (): void => harnais.detectChanges();
  const texte = (selecteur: string): string => lisible(rendu.querySelector(selecteur)?.textContent);

  beforeEach(async () => {
    depot = new FichesPrestatairesRepositoryFactice();
    TestBed.configureTestingModule({
      imports: [NoopAnimationsModule],
      providers: [
        provideRouter([
          {
            path: 'client',
            // Le port est lié par la route de l'espace client, comme `provideDepotsClient()` dans `app.routes.ts`.
            providers: [{ provide: FICHES_PRESTATAIRES_REPOSITORY, useValue: depot }],
            children: [
              { path: 'prestataires/:id', component: FichePrestataireComponent },
              { path: 'recherche', component: PageVideComponent },
            ],
          },
        ]),
      ],
    });
    harnais = await RouterTestingHarness.create();
  });

  afterEach(() => appliquerThemeDeTest(false));

  describe('chargement', () => {
    it('lit la fiche et le Trust Score du prestataire de l’adresse, en parallèle, et annonce le chargement', async () => {
      await ouvrir('p1');
      expect(depot.ficheAppels.parametres()).toEqual(['p1']);
      expect(depot.trustScoreAppels.parametres()).toEqual(['p1']);
      expect(texte('[role="status"]')).toBe('Chargement du profil…');
      expect(rendu.querySelector('.fp__heros')).toBeNull();
    });

    it('décode l’identifiant de l’adresse avant de le transmettre', async () => {
      await ouvrir('p%201');
      expect(depot.ficheAppels.parametres()).toEqual(['p 1']);
      expect(depot.trustScoreAppels.parametres()).toEqual(['p 1']);
    });

    it('dit pourquoi la fiche est indisponible et permet de réessayer', async () => {
      await ouvrir('p1');
      depot.ficheAppels.echouer(erreurHttp(500, 'détail interne'));
      depot.trustScoreAppels.repondre(unTrustScore());
      rafraichir();
      expect(texte('[role="alert"]')).toContain('Le profil de ce prestataire n’a pas pu être chargé.');
      expect(rendu.textContent).not.toContain('détail interne');
      expect(rendu.querySelector('.fp__heros')).toBeNull();

      rendu.querySelector<HTMLButtonElement>('.fp__reessayer')!.click();
      rafraichir();
      expect(depot.ficheAppels.nombre).toBe(2);
      expect(depot.ficheAppels.parametres()).withContext('nouvel essai pour le même prestataire').toEqual(['p1']);
      expect(depot.trustScoreAppels.nombre).withContext('le Trust Score déjà lu n’est pas relu').toBe(1);
      expect(texte('[role="status"]')).toBe('Chargement du profil…');
      depot.ficheAppels.repondre(uneFiche());
      rafraichir();
      expect(texte('.fp__nom')).toBe('Awa Koné');
      expect(texte('app-trust-score .ts__score')).toBe('78');
    });

    it('relit aussi le Trust Score s’il avait échoué quand on réessaie la fiche', async () => {
      await ouvrir('p1');
      depot.ficheAppels.echouer(erreurHttp(0, ''));
      depot.trustScoreAppels.echouer(erreurHttp(0, ''));
      rafraichir();
      rendu.querySelector<HTMLButtonElement>('.fp__reessayer')!.click();
      expect(depot.ficheAppels.nombre).toBe(2);
      expect(depot.ficheAppels.parametres()).toEqual(['p1']);
      expect(depot.trustScoreAppels.nombre).toBe(2);
      expect(depot.trustScoreAppels.parametres()).toEqual(['p1']);
    });

    it('change de prestataire quand l’adresse change, et ignore la réponse tardive de l’ancien', async () => {
      await ouvrir('p1');
      await ouvrir('p2');
      expect(depot.ficheAppels.parametres()).toEqual(['p2']);
      expect(depot.trustScoreAppels.parametres()).toEqual(['p2']);
      depot.ficheAppels.repondre(uneFiche({ id: 'p2', nom: 'Bamba Ali' }), 1);
      depot.ficheAppels.repondre(uneFiche({ id: 'p1', nom: 'Awa Koné' }), 0);
      depot.trustScoreAppels.repondre(unTrustScore({ prestataireId: 'p2', score: 64 }), 1);
      depot.trustScoreAppels.repondre(unTrustScore({ prestataireId: 'p1', score: 90 }), 0);
      rafraichir();
      expect(texte('.fp__nom')).toBe('Bamba Ali');
      expect(texte('app-trust-score .ts__score')).toBe('64');
    });

    it('ramène à la recherche', async () => {
      await ouvrir('p1');
      expect(rendu.querySelector('a.fp__retour')?.getAttribute('href')).toBe('/client/recherche');
      expect(texte('a.fp__retour')).toContain('Retour à la recherche');
    });
  });

  describe('fiche chargée', () => {
    beforeEach(async () => {
      await ouvrir('p1');
      depot.ficheAppels.repondre(uneFiche({
        photoUrl: null,
        quartierNom: 'Cocody, Abidjan',
        noteMoyenne: 4.3,
        nbEvaluations: 3,
        services: [unServiceFiche({ id: 's1', disponible: false, titre: 'Pose' }), unServiceFiche({ id: 's2', titre: 'Débouchage' })],
        avis: [unAvis({ evaluateurNom: 'Koffi A.', note: 4, commentaire: 'Travail soigné.' })],
      }));
      rafraichir();
    });

    it('présente le prestataire : initiales, nom en titre de page, quartier', () => {
      expect(rendu.querySelector('h1.fp__nom')?.textContent?.trim()).toBe('Awa Koné');
      expect(rendu.querySelector('.fp__heros')?.getAttribute('aria-labelledby')).toBe('fp-nom');
      expect(texte('app-avatar')).toBe('AK');
      expect(texte('.fp__quartier mat-icon')).toBe('place');
      expect(texte('.fp__quartier')).toBe('placeCocody, Abidjan');
    });

    it('résume la note des clients, le nombre d’avis révélés et de services publiés', () => {
      const chiffres = Array.from(rendu.querySelectorAll('.fp__chiffre-bloc')).map(
        (b) => `${lisible(b.querySelector('dt')?.textContent)} = ${lisible(b.querySelector('.fp__chiffre')?.textContent)}`,
      );
      expect(chiffres).toEqual(['Note moyenne = 4,3', 'Avis révélés = 3', 'Services publiés = 2']);
      expect(rendu.querySelector('.fp__etoiles')?.getAttribute('aria-label')).toBe('Note moyenne : 4,3 sur 5');
      expect(rendu.querySelectorAll('.fp__etoile--pleine').length).toBe(4);
    });

    it('liste ses services, disponibles d’abord, et les avis révélés des clients', () => {
      expect(Array.from(rendu.querySelectorAll('app-services-fiche .sf__titre')).map((t) => lisible(t.textContent)))
        .toEqual(['Débouchage', 'Pose']);
      expect(texte('app-avis-recus .ar__auteur')).toBe('Koffi A.');
      expect(texte('app-avis-recus .ar__commentaire')).toBe('Travail soigné.');
    });

    it('n’affiche aucune coordonnée du prestataire : ni e-mail, ni téléphone, ni lien pour les joindre hors de Kartier', () => {
      expect(rendu.querySelector('a[href^="mailto:"], a[href^="tel:"]')).toBeNull();
      expect(rendu.querySelector('.fp__email, .fp__telephone')).toBeNull();
    });

    it('affiche le Trust Score vu par un client : jauge, niveau de confiance et seuils de lecture', () => {
      depot.trustScoreAppels.repondre(unTrustScore({ score: 85 }));
      rafraichir();
      expect(texte('app-trust-score .ts__score')).toBe('85');
      expect(texte('app-trust-score .nc__libelle')).toBe('Confiance élevée');
      expect(rendu.querySelector('app-trust-score .ts__reperes')).not.toBeNull();
      expect(texte('app-trust-score .ts__sous-titre')).toContain("l'activité du prestataire");
    });

    it('dit « Pas encore de score » pour un nouveau prestataire', () => {
      depot.trustScoreAppels.repondre(unTrustScoreNonCalcule());
      rafraichir();
      expect(texte('app-trust-score .nc__libelle')).toBe('Pas encore de score');
      expect(texte('app-trust-score .ts__score')).toBe('—');
    });

    it('n’affiche le badge « Compte vérifié par Kartier » que si le serveur l’affirme', () => {
      expect(rendu.querySelector('.fp__verifie')).withContext('Trust Score en cours de lecture').toBeNull();
      depot.trustScoreAppels.repondre(unTrustScore());
      rafraichir();
      expect(rendu.querySelector('.fp__verifie')).withContext('compte non vérifié').toBeNull();
    });

    it('n’affiche pas le badge quand la réponse ne dit rien de la vérification (métrique absente)', () => {
      depot.trustScoreAppels.repondre(unTrustScore({ metriques: [] }));
      rafraichir();
      expect(rendu.querySelector('.fp__verifie')).toBeNull();
    });

    it('affiche le badge « Compte vérifié par Kartier » pour un compte vérifié, même sans score calculé', () => {
      depot.trustScoreAppels.repondre(unTrustScoreNonCalcule({
        metriques: unTrustScoreVerifie().metriques.filter((m) => m.code === 'VERIFICATION'),
      }));
      rafraichir();
      expect(texte('.fp__verifie mat-icon')).toBe('verified');
      expect(texte('.fp__verifie-libelle')).toBe('Compte vérifié par Kartier');
      expect(rendu.querySelector('.fp__verifie mat-icon')?.getAttribute('aria-hidden')).toBe('true');
    });

    it("garde la fiche quand le Trust Score échoue (sans badge ni niveau), et ne relit que le Trust Score", () => {
      depot.trustScoreAppels.echouer(erreurHttp(404, 'Prestataire introuvable'));
      rafraichir();
      expect(texte('.fp__nom')).toBe('Awa Koné');
      expect(texte('app-trust-score [role="alert"]')).toContain('Prestataire introuvable');
      expect(rendu.querySelector('.fp__verifie')).toBeNull();
      expect(rendu.querySelector('app-niveau-confiance')).toBeNull();

      rendu.querySelector<HTMLButtonElement>('app-trust-score .ts__reessayer')!.click();
      rafraichir();
      expect(depot.trustScoreAppels.nombre).toBe(2);
      expect(depot.trustScoreAppels.parametres()).toEqual(['p1']);
      expect(depot.ficheAppels.nombre).toBe(1);
      depot.trustScoreAppels.repondre(unTrustScoreVerifie());
      rafraichir();
      expect(rendu.querySelector('.fp__verifie')).not.toBeNull();
    });

    it('garde des textes lisibles (AA) dans le héros, dans les deux thèmes', () => {
      depot.trustScoreAppels.repondre(unTrustScoreVerifie());
      rafraichir();
      for (const sombre of [false, true]) {
        appliquerThemeDeTest(sombre);
        for (const selecteur of ['.fp__nom', '.fp__quartier', '.fp__verifie', '.fp__libelle', '.fp__chiffre', '.fp__retour']) {
          expect(contrasteDe(rendu.querySelector<HTMLElement>(selecteur)!))
            .withContext(`${selecteur}, thème ${sombre ? 'sombre' : 'clair'}`)
            .toBeGreaterThanOrEqual(4.5);
        }
      }
    });
  });

  it('sans avis ni service : le dit, plutôt que d’afficher des listes vides', async () => {
    await ouvrir('p1');
    depot.ficheAppels.repondre(uneFiche({ noteMoyenne: null, nbEvaluations: 0, services: [], avis: [] }));
    rafraichir();
    expect(texte('.fp__chiffre-bloc:first-child .fp__chiffre')).toBe('—');
    expect(texte('app-services-fiche .sf__vide')).toBe('Aucun service publié pour le moment.');
    expect(texte('app-avis-recus .ar__vide')).toBe('Aucun avis révélé pour l’instant.');
  });
});

describe('FichePrestataireComponent — avec le vrai dépôt HTTP (backend #81)', () => {
  it('n’affiche ni l’e-mail ni le téléphone que la réponse du serveur contient', async () => {
    TestBed.configureTestingModule({
      imports: [NoopAnimationsModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'client', providers: provideDepotsClient(), children: [{ path: 'prestataires/:id', component: FichePrestataireComponent }] }]),
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const harnais = await RouterTestingHarness.create();
    await harnais.navigateByUrl('/client/prestataires/p1');
    http.expectOne(`${environment.apiUrl}/users/p1/profile`).flush({
      id: 'p1', nom: 'Awa Koné', email: 'awa.kone@exemple.ci', telephone: '+225 01 02 03 04 05', photoUrl: null,
      quartierNom: 'Cocody, Abidjan', noteMoyenne: 4.3, nbEvaluations: 3,
      services: [{ id: 's1', categorie: 'PLOMBERIE', titre: 'Réparation de fuites', description: null, tarif: 5000, disponible: true }],
      evaluations: [],
    });
    http.expectOne(`${environment.apiUrl}/prestataires/p1/trust-score`).flush({
      prestataireId: 'p1', statut: 'CALCULE', score: 81, couverture: 70,
      metriques: [{ code: 'VERIFICATION', poids: 15, statut: 'DISPONIBLE', valeur: 100, observations: 1 }],
    });
    harnais.detectChanges();
    const rendu = harnais.routeNativeElement!;
    expect(lisible(rendu.querySelector('.fp__nom')?.textContent)).toBe('Awa Koné');
    expect(lisible(rendu.querySelector('.fp__verifie')?.textContent)).toContain('Compte vérifié par Kartier');
    expect(rendu.innerHTML).not.toContain('awa.kone@exemple.ci');
    expect(rendu.innerHTML).not.toContain('01 02 03 04 05');
    http.verify();
  });
});
