import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { HORLOGE } from '../../../../core/temps/horloge';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { COHORTES_REPOSITORY } from '../../domain/repositories/analytics.repositories';
import { CohortesRepositoryFactice } from '../../testing/cohortes-factice';
import { cohorteDeTest, retentionAoutSeptembre, retentionDeTest } from '../../testing/donnees-cohortes';
import { CohortesComponent } from './cohortes.component';

/** La page dans un cadre de largeur donnée (le contenu de la coque d'administration). */
@Component({
  standalone: true,
  imports: [CohortesComponent],
  template: `<div class="cadre" [style.width.px]="largeur"><app-cohortes></app-cohortes></div>`,
})
class CadreComponent {
  largeur = 1100;
}

describe('CohortesComponent', () => {
  let depot: CohortesRepositoryFactice;
  let fixture: ComponentFixture<CadreComponent>;
  let rendu: HTMLElement;

  beforeEach(() => {
    depot = new CohortesRepositoryFactice();
    TestBed.configureTestingModule({
      imports: [CadreComponent],
      providers: [
        provideNoopAnimations(),
        { provide: COHORTES_REPOSITORY, useValue: depot },
        { provide: HORLOGE, useValue: () => new Date(2026, 11, 26, 10, 0, 0) },
      ],
    });
    fixture = TestBed.createComponent(CadreComponent);
    fixture.detectChanges();
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  const texte = (e: Element | null): string => (e?.textContent ?? '').replace(/\s/g, ' ').replace(/\s+/g, ' ').trim();
  const annonce = (): string => texte(rendu.querySelector('.co__masque[role="status"]'));
  const titreMatrice = (): string => texte(rendu.querySelector('app-matrice-retention caption'));
  /** Le bouton dont le libellé visible commence par `libelle` (icônes décoratives exclues : leur ligature n'est pas lue). */
  const bouton = (selecteur: string, libelle: string): HTMLButtonElement =>
    Array.from(rendu.querySelectorAll<HTMLButtonElement>(selecteur)).find((b) => {
      const copie = b.cloneNode(true) as HTMLElement;
      copie.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
      return texte(copie).startsWith(libelle);
    })!;
  function repondre(...args: Parameters<CohortesRepositoryFactice['appels']['repondre']>): void {
    depot.appels.repondre(...args);
    fixture.detectChanges();
  }
  function echouer(...args: Parameters<CohortesRepositoryFactice['appels']['echouer']>): void {
    depot.appels.echouer(...args);
    fixture.detectChanges();
  }

  describe('premier chargement', () => {
    it('lit la plage par défaut du serveur dès l’ouverture et l’annonce, sans matrice vide', () => {
      expect(depot.appels.parametres()).toEqual([null]);
      expect(texte(rendu.querySelector('h1'))).toBe('Rétention des inscrits');
      expect(texte(rendu.querySelector('.co__attente'))).toBe('Chargement des cohortes…');
      expect(annonce()).toBe('Chargement des cohortes…');
      expect(rendu.querySelectorAll('[role="status"], [aria-live]').length).withContext('une seule zone d’annonce').toBe(1);
      expect(rendu.querySelector('app-matrice-retention')).toBeNull();
      expect(rendu.querySelector('.co__actualiser')).toBeNull();
    });

    it('affiche résumé, légende, matrice et règle des cohortes reçues ; les filtres prennent la plage du serveur', () => {
      repondre(retentionAoutSeptembre());
      expect(rendu.querySelector('.co__attente')).toBeNull();
      expect(texte(rendu.querySelector('.rc__inscrits'))).toContain('15 inscrits');
      expect(rendu.querySelector('app-legende-retention')).not.toBeNull();
      expect(titreMatrice()).toBe('Rétention de tous les inscrits par mois d’inscription, d’août 2026 à septembre 2026');
      expect(texte(rendu.querySelector('.co__regle'))).toContain('Les connexions ne sont pas comptées.');
      expect(rendu.querySelector<HTMLInputElement>('input[name="depuis"]')!.value).toBe('2026-08');
      expect(rendu.querySelector<HTMLInputElement>('input[name="jusqua"]')!.value).toBe('2026-09');
      expect(annonce()).toBe('Rétention de tous les inscrits d’août 2026 à septembre 2026 : 15 inscrits.');
    });

    it('un échec sans cohortes : le message en alerte et « Réessayer », qui relit', () => {
      echouer({ type: 'ACCES_REFUSE', motif: 'Réservé aux administrateurs' });
      const alerte = rendu.querySelector('.co__erreur[role="alert"]');
      expect(texte(alerte?.querySelector('p') ?? null)).toBe('Accès refusé : réservé aux administrateurs');
      expect(rendu.querySelector('.co__attente')).toBeNull();

      alerte!.querySelector<HTMLButtonElement>('.co__reessayer')!.click();
      fixture.detectChanges();
      expect(depot.appels.nombre).toBe(2);
      expect(rendu.querySelector('.co__erreur')).toBeNull();
      expect(rendu.querySelector('.co__attente')).not.toBeNull();
    });
  });

  describe('filtres', () => {
    beforeEach(() => repondre(retentionAoutSeptembre()));

    it('type d’utilisateur : la matrice suit, sans requête', () => {
      bouton('button.sc__bouton', 'Clients').click();
      fixture.detectChanges();
      expect(depot.appels.nombre).toBe(1);
      expect(titreMatrice()).toContain('Rétention des clients');
      expect(annonce()).toBe('Rétention des clients d’août 2026 à septembre 2026 : 13 inscrits.');
    });

    it('période (raccourci) : lit la plage ; la matrice reste, atténuée et occupée, jusqu’à la réponse', () => {
      bouton('button.pc__raccourci', '6 derniers mois').click();
      fixture.detectChanges();
      expect(depot.appels.parametres()).toEqual([{ depuis: { annee: 2026, numero: 7 }, jusqua: { annee: 2026, numero: 12 } }]);
      const section = rendu.querySelector('.co__matrice')!;
      expect(section.getAttribute('aria-busy')).toBe('true');
      expect(section.classList).toContain('co__matrice--attente');
      expect(titreMatrice()).toContain('d’août 2026 à septembre 2026');
      expect(annonce()).toBe('Chargement des cohortes de juillet 2026 à décembre 2026…');
      expect(bouton('button.co__actualiser', 'Actualiser').disabled).toBeTrue();

      repondre(retentionDeTest({ plage: { depuis: { annee: 2026, numero: 7 }, jusqua: { annee: 2026, numero: 12 } } }));
      expect(rendu.querySelector('.co__matrice')!.getAttribute('aria-busy')).toBe('false');
    });

    it('période (saisie) : « Afficher » lit la plage saisie', () => {
      const depuis = rendu.querySelector<HTMLInputElement>('input[name="depuis"]')!;
      depuis.value = '2026-05';
      depuis.dispatchEvent(new Event('input'));
      bouton('button[type="submit"]', 'Afficher').click();
      fixture.detectChanges();
      expect(depot.appels.parametres()).toEqual([{ depuis: { annee: 2026, numero: 5 }, jusqua: { annee: 2026, numero: 9 } }]);
    });

    it('un refus du serveur garde la matrice affichée, en bandeau qui nomme la période refusée', () => {
      bouton('button.pc__raccourci', '24 derniers mois').click();
      fixture.detectChanges();
      echouer({ type: 'PLAGE_REFUSEE', motif: '« jusqua » ne peut pas dépasser le mois en cours' });
      const bandeau = rendu.querySelector('.co__erreur.co__erreur--bandeau[role="alert"]');
      expect(texte(bandeau?.querySelector('p') ?? null)).toBe(
        'Les cohortes de janvier 2025 à décembre 2026 n’ont pas pu être chargées. ' +
          'Période refusée par le serveur : « jusqua » ne peut pas dépasser le mois en cours',
      );
      expect(titreMatrice()).toContain('d’août 2026 à septembre 2026');
    });

    it('« Actualiser » relit la plage affichée', () => {
      bouton('button.co__actualiser', 'Actualiser').click();
      fixture.detectChanges();
      expect(depot.appels.parametres()).toEqual([{ depuis: { annee: 2026, numero: 8 }, jusqua: { annee: 2026, numero: 9 } }]);
    });
  });

  it('un segment sans inscrit sur la plage : le dit, sans matrice ni légende', () => {
    const calculeLe = new Date(2026, 11, 25, 10, 0, 0);
    repondre(retentionDeTest({
      calculeLe,
      cohortes: [
        cohorteDeTest({ annee: 2026, numero: 8 }, calculeLe, { inscrits: 4, actifs: [1, 0, 0] }),
        cohorteDeTest({ annee: 2026, numero: 9 }, calculeLe, { inscrits: 1, actifs: [1, 1, 0] }),
      ],
    }));
    bouton('button.sc__bouton', 'Prestataires').click();
    fixture.detectChanges();
    expect(texte(rendu.querySelector('.co__vide'))).toBe('Aucun prestataire inscrit d’août 2026 à septembre 2026.');
    expect(rendu.querySelector('app-matrice-retention')).toBeNull();
    expect(rendu.querySelector('app-legende-retention')).toBeNull();
    expect(texte(rendu.querySelector('.rc__inscrits'))).withContext('le résumé reste').toContain('5 inscrits');
  });

  it('tient dans 360 px sans défilement horizontal (téléphone)', () => {
    fixture.componentInstance.largeur = 360;
    repondre(retentionAoutSeptembre());
    const page = rendu.querySelector<HTMLElement>('app-cohortes')!;
    expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);
    expect(page.getBoundingClientRect().width).toBeLessThanOrEqual(360);
  });

  for (const sombre of [false, true]) {
    it(`thème ${sombre ? 'sombre' : 'clair'} : titres, bandeau d’erreur et état vide lisibles (AA)`, () => {
      appliquerThemeDeTest(sombre);
      const calculeLe = new Date(2026, 11, 25, 10, 0, 0);
      repondre(retentionDeTest({
        calculeLe,
        cohortes: [
          cohorteDeTest({ annee: 2026, numero: 8 }, calculeLe, { inscrits: 4, actifs: [1, 0, 0] }),
          cohorteDeTest({ annee: 2026, numero: 9 }, calculeLe, { inscrits: 1, actifs: [1, 1, 0] }),
        ],
      }));
      bouton('button.pc__raccourci', '6 derniers mois').click();
      fixture.detectChanges();
      echouer({ type: 'HORS_LIGNE' });
      const verifier = (selecteur: string, nombre: number): void => {
        const textes = Array.from(rendu.querySelectorAll<HTMLElement>(selecteur));
        expect(textes.length).withContext(selecteur).toBe(nombre);
        for (const element of textes) {
          expect(contrasteDe(element)).withContext(element.className).toBeGreaterThanOrEqual(4.5);
        }
      };
      verifier('h1, .co__sous-titre, .co__erreur p, .co__regle', 4);
      bouton('button.sc__bouton', 'Prestataires').click();
      fixture.detectChanges();
      verifier('.co__vide', 1);
    });
  }
});
