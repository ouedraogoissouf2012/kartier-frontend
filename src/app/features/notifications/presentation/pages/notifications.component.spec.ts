import { Component } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HORLOGE } from '../../../../core/temps/horloge';
import { anneauxFocusVisible } from '../../../../core/theme/testing/anneau-focus';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { EchecNotifications } from '../../domain/models/echec-notifications.model';
import { NotificationRecue } from '../../domain/models/notification-recue.model';
import { NOTIFICATIONS_REPOSITORY } from '../../domain/repositories/notifications.repositories';
import { NotificationsRepositoryFactice } from '../../testing/doubles-notifications';
import { uneNotification } from '../../testing/donnees';
import { CompteurNotifications } from '../compteur-notifications';
import { ESPACE_ADMINISTRATION } from '../libelles-notifications';
import { NotificationsComponent } from './notifications.component';

/** Samedi 26 décembre 2026, 10 h. */
const SAMEDI = new Date(2026, 11, 26, 10, 0);

const BOITE: readonly NotificationRecue[] = [
  uneNotification({ id: 'hier', titre: 'Paiement sécurisé', lue: false, recueLe: new Date(2026, 11, 25, 18, 5) }),
  uneNotification({ id: 'auj', titre: 'Nouveau devis', lue: false, recueLe: new Date(2026, 11, 26, 8, 30) }),
  uneNotification({ id: 'lue', titre: 'Demande acceptée', lue: true, recueLe: new Date(2026, 11, 20, 9, 0) }),
];

describe('NotificationsComponent (page)', () => {
  let fixture: ComponentFixture<NotificationsComponent>;
  let rendu: HTMLElement;
  let depot: NotificationsRepositoryFactice;
  let compteur: jasmine.SpyObj<Pick<CompteurNotifications, 'actualiser'>>;
  let snackBar: jasmine.SpyObj<MatSnackBar>;

  function configurer(donneesRoute: Record<string, unknown> | null = null): void {
    depot = new NotificationsRepositoryFactice();
    compteur = jasmine.createSpyObj<Pick<CompteurNotifications, 'actualiser'>>('CompteurNotifications', ['actualiser']);
    snackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);
    TestBed.configureTestingModule({
      imports: [NotificationsComponent, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        { provide: NOTIFICATIONS_REPOSITORY, useValue: depot },
        { provide: CompteurNotifications, useValue: compteur },
        { provide: MatSnackBar, useValue: snackBar },
        { provide: HORLOGE, useValue: () => SAMEDI },
        ...(donneesRoute === null ? [] : [{ provide: ActivatedRoute, useValue: { snapshot: { data: donneesRoute } } }]),
      ],
    });
    fixture = TestBed.createComponent(NotificationsComponent);
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  }

  afterEach(() => appliquerThemeDeTest(false));

  function repondre(boite: readonly NotificationRecue[]): void {
    depot.boiteAppels.repondre(boite);
    fixture.detectChanges();
  }

  const texte = (selecteur: string): string => rendu.querySelector(selecteur)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const bouton = (libelle: string): HTMLButtonElement | undefined =>
    Array.from(rendu.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.includes(libelle));

  describe('chargement', () => {
    beforeEach(() => configurer());

    it('lit la boîte à l’ouverture et l’annonce en cours, sans liste ni bouton d’action', () => {
      expect(depot.boiteAppels.nombre).toBe(1);
      expect(rendu.querySelector('h1')?.textContent?.trim()).toBe('Notifications');
      const attente = rendu.querySelector('[role="status"]');
      expect(attente?.textContent).toContain('Chargement des notifications');
      expect(rendu.querySelector('app-liste-notifications')).toBeNull();
      expect(rendu.querySelector('.nt__vide')).toBeNull();
      expect(bouton('Actualiser')).toBeUndefined();
    });
  });

  describe('boîte chargée', () => {
    beforeEach(() => configurer());

    it('range les notifications par jour, la plus récente d’abord (Aujourd’hui, Hier, puis le mois)', () => {
      repondre(BOITE);
      const titres = Array.from(rendu.querySelectorAll('h2')).map((t) => t.textContent?.trim());
      expect(titres).toEqual(['Aujourd’hui', 'Hier', 'Décembre']);
      const cartes = Array.from(rendu.querySelectorAll('.cn__titre')).map((t) => (t.textContent ?? '').replace('Non lue : ', '').trim());
      expect(cartes).toEqual(['Nouveau devis', 'Paiement sécurisé', 'Demande acceptée']);
      expect(texte('time.cn__date')).toBe('08:30');
    });

    it('dit le nombre de non lues de la liste affichée et propose « Tout marquer comme lu »', () => {
      repondre(BOITE);
      expect(texte('.bnl__nombre')).toBe('2 non lues');
      expect(bouton('Tout marquer comme lu')).toBeDefined();
    });

    it('sans non lue, ne propose pas « Tout marquer comme lu »', () => {
      repondre([uneNotification({ lue: true })]);
      expect(rendu.querySelector('app-barre-non-lues')).toBeNull();
    });

    it('fait relire la pastille du menu à chaque lecture réussie de la boîte', () => {
      repondre(BOITE);
      expect(compteur.actualiser).toHaveBeenCalledTimes(1);
    });

    it('les cartes ne réagissent pas au clic : aucun marquage individuel n’existe (backend #76)', () => {
      repondre(BOITE);
      rendu.querySelector<HTMLElement>('.cn--non-lue')!.click();
      fixture.detectChanges();
      expect(depot.marquerToutesLuesAppels.nombre).toBe(0);
      expect(depot.boiteAppels.nombre).toBe(1);
      expect(rendu.querySelectorAll('.cn--non-lue').length).toBe(2);
    });
  });

  describe('boîte vide', () => {
    it('client ou prestataire : « Aucune notification » et ce dont on sera prévenu', () => {
      configurer();
      repondre([]);
      expect(texte('.nt__vide-titre')).toBe('Aucune notification');
      expect(texte('.nt__vide-texte')).toBe(
        'Vous serez prévenu ici de l’avancement de vos demandes, de vos devis et de vos paiements.',
      );
      expect(rendu.querySelector('app-barre-non-lues')).toBeNull();
      expect(bouton('Actualiser')).withContext('une boîte vide peut être actualisée').toBeDefined();
    });

    it('administration : les litiges à concilier ou à trancher (donnée de la route)', () => {
      configurer({ espace: ESPACE_ADMINISTRATION });
      repondre([]);
      expect(texte('.nt__vide-texte')).toBe('Vous serez prévenu ici des litiges à concilier ou à trancher.');
    });
  });

  describe('échec du chargement (NT-11 : un échec n’est jamais une liste vide, #19)', () => {
    beforeEach(() => configurer());

    it('hors ligne : le dit, propose « Réessayer », et ne montre ni liste ni boîte vide', () => {
      depot.boiteAppels.echouer(new EchecNotifications('HORS_LIGNE'));
      fixture.detectChanges();
      const alerte = rendu.querySelector('[role="alert"]');
      expect(alerte).not.toBeNull();
      expect(texte('.nt__erreur-titre')).toBe('Pas de connexion internet');
      expect(texte('.nt__erreur-texte')).toBe('Vérifiez votre connexion, puis réessayez.');
      expect(rendu.querySelector('.nt__vide')).toBeNull();
      expect(rendu.querySelector('app-liste-notifications')).toBeNull();
      expect(rendu.querySelector('[role="status"]')).toBeNull();
    });

    it('« Réessayer » relit la boîte et l’affiche', () => {
      depot.boiteAppels.echouer(new EchecNotifications('INCONNUE'));
      fixture.detectChanges();
      bouton('Réessayer')!.click();
      fixture.detectChanges();
      expect(depot.boiteAppels.nombre).toBe(2);
      expect(rendu.querySelector('[role="status"]')?.textContent).toContain('Chargement des notifications');
      repondre(BOITE);
      expect(rendu.querySelectorAll('.cn').length).toBe(3);
    });

    it('service introuvable : pas de « Réessayer » (une nouvelle tentative ne changerait rien)', () => {
      depot.boiteAppels.echouer(new EchecNotifications('INTROUVABLE'));
      fixture.detectChanges();
      expect(texte('.nt__erreur-texte')).toBe('Ce service ne répond pas pour le moment.');
      expect(bouton('Réessayer')).toBeUndefined();
    });
  });

  describe('« Tout marquer comme lu »', () => {
    beforeEach(() => {
      configurer();
      repondre(BOITE);
    });

    it('marque toutes les notifications, l’annonce, retire la barre et fait relire la pastille', () => {
      bouton('Tout marquer comme lu')!.click();
      fixture.detectChanges();
      expect(depot.marquerToutesLuesAppels.nombre).toBe(1);
      expect(rendu.querySelector('.bnl__action')?.getAttribute('aria-disabled')).toBe('true');
      depot.marquerToutesLuesAppels.repondre(undefined);
      fixture.detectChanges();
      expect(rendu.querySelector('.cn--non-lue')).toBeNull();
      expect(rendu.querySelector('app-barre-non-lues')).toBeNull();
      expect(snackBar.open).toHaveBeenCalledOnceWith(
        'Toutes les notifications sont marquées comme lues.',
        'OK',
        jasmine.objectContaining({ politeness: 'polite' }),
      );
      expect(compteur.actualiser).toHaveBeenCalledTimes(2);
      expect(depot.boiteAppels.nombre).withContext('relecture silencieuse').toBe(2);
    });

    it('en cas d’échec, l’annonce et laisse la liste telle quelle', () => {
      bouton('Tout marquer comme lu')!.click();
      depot.marquerToutesLuesAppels.echouer(new EchecNotifications('HORS_LIGNE'));
      fixture.detectChanges();
      expect(rendu.querySelectorAll('.cn--non-lue').length).toBe(2);
      expect(snackBar.open).toHaveBeenCalledOnceWith(
        'Pas de connexion internet : vos notifications n’ont pas été marquées comme lues.',
        'OK',
        jasmine.any(Object),
      );
    });

    it('ramène le focus au titre de la page quand le bouton focalisé disparaît avec la barre (clavier)', fakeAsync(() => {
      const action = rendu.querySelector<HTMLButtonElement>('button.bnl__action')!;
      action.focus();
      action.click();
      depot.marquerToutesLuesAppels.repondre(undefined);
      fixture.detectChanges();
      tick();
      const titre = rendu.querySelector<HTMLElement>('h1')!;
      expect(document.activeElement).withContext(`focus sur ${document.activeElement?.tagName}`).toBe(titre);
      expect(titre.getAttribute('tabindex')).toBe('-1');
    }));

    it('ne vole pas le focus s’il est ailleurs quand le marquage aboutit', fakeAsync(() => {
      bouton('Tout marquer comme lu')!.click();
      const actualiser = bouton('Actualiser')!;
      actualiser.focus();
      depot.marquerToutesLuesAppels.repondre(undefined);
      fixture.detectChanges();
      tick();
      expect(document.activeElement).toBe(actualiser);
    }));

    it('un second clic pendant le marquage n’envoie rien', () => {
      bouton('Tout marquer comme lu')!.click();
      fixture.detectChanges();
      bouton('Tout marquer comme lu')!.click();
      expect(depot.marquerToutesLuesAppels.nombre).toBe(1);
    });
  });

  describe('« Actualiser »', () => {
    beforeEach(() => {
      configurer();
      repondre(BOITE);
    });

    it('relit la boîte sans la masquer, indisponible pendant la lecture, sans annonce quand elle réussit', () => {
      bouton('Actualiser')!.click();
      fixture.detectChanges();
      expect(depot.boiteAppels.nombre).toBe(2);
      expect(rendu.querySelectorAll('.cn').length).withContext('la liste reste affichée').toBe(3);
      expect(bouton('Actualiser')!.getAttribute('aria-disabled')).toBe('true');
      bouton('Actualiser')!.click();
      expect(depot.boiteAppels.nombre).toBe(2);
      repondre([uneNotification({ id: 'neuve', lue: false, recueLe: new Date(2026, 11, 26, 9, 55) }), ...BOITE]);
      expect(rendu.querySelectorAll('.cn').length).toBe(4);
      expect(bouton('Actualiser')!.getAttribute('aria-disabled')).not.toBe('true');
      expect(snackBar.open).not.toHaveBeenCalled();
    });

    it('annonce un échec et garde la liste', () => {
      bouton('Actualiser')!.click();
      depot.boiteAppels.echouer(new EchecNotifications('INCONNUE'));
      fixture.detectChanges();
      expect(rendu.querySelectorAll('.cn').length).toBe(3);
      expect(snackBar.open).toHaveBeenCalledOnceWith(
        'La liste n’a pas pu être actualisée. Réessayez dans un instant.',
        'OK',
        jasmine.any(Object),
      );
    });
  });

  describe('mise en page', () => {
    /** La fenêtre de Karma est étroite : selon sa largeur réelle, c'est la disposition téléphone ou bureau qui s'applique. */
    const telephone = (): boolean => matchMedia('(max-width: 767px)').matches;

    it('porte sa propre marge intérieure, comme les autres pages des espaces client et prestataire', () => {
      configurer();
      const style = getComputedStyle(rendu);
      const [verticale, horizontale] = telephone() ? ['20px', '16px'] : ['32px', '40px'];
      expect([style.paddingTop, style.paddingLeft]).toEqual([verticale, horizontale]);
    });

    it('n’en ajoute pas dans la coque administrateur, qui en porte déjà une (--marge-page: 0)', () => {
      @Component({
        standalone: true,
        imports: [NotificationsComponent],
        template: `<div style="--marge-page: 0px"><app-notifications></app-notifications></div>`,
      })
      class CoqueAvecMarge {}
      configurer();
      const hote = TestBed.createComponent(CoqueAvecMarge);
      hote.detectChanges();
      const page = hote.nativeElement.querySelector('app-notifications') as HTMLElement;
      expect(getComputedStyle(page).paddingTop).toBe('0px');
      expect(getComputedStyle(page).paddingLeft).toBe('0px');
    });

    it('ne déborde pas horizontalement dans une colonne de 360 px', () => {
      configurer();
      rendu.style.width = '360px';
      repondre([
        uneNotification({ id: 'long', titre: 'Référence-7f1c2a4e-0000-4000-8000-000000000001-sans-espace-aucune', lue: false }),
        ...BOITE,
      ]);
      expect(rendu.scrollWidth).toBeLessThanOrEqual(rendu.clientWidth);
    });

    for (const sombre of [false, true]) {
      it(`garde l’en-tête et la boîte vide lisibles (AA) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
        configurer();
        appliquerThemeDeTest(sombre);
        repondre([]);
        for (const selecteur of ['h1', '.nt__sous-titre', '.nt__vide-titre', '.nt__vide-texte', 'button.nt__actualiser']) {
          const ratio = contrasteDe(rendu.querySelector<HTMLElement>(selecteur)!);
          expect(ratio).withContext(`${selecteur} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
        }
      });

      it(`« Actualiser » montre un anneau de focus net au clavier en thème ${sombre ? 'sombre' : 'clair'}`, () => {
        configurer();
        appliquerThemeDeTest(sombre);
        repondre([]);
        const actualiser = rendu.querySelector<HTMLButtonElement>('button.nt__actualiser')!;
        expect(anneauxFocusVisible(actualiser)).toContain('2px solid var(--k-text-strong)');
      });

      it(`« Réessayer » montre un anneau de focus net au clavier en thème ${sombre ? 'sombre' : 'clair'}`, () => {
        configurer();
        appliquerThemeDeTest(sombre);
        depot.boiteAppels.echouer(new EchecNotifications('HORS_LIGNE'));
        fixture.detectChanges();
        const reessayer = rendu.querySelector<HTMLButtonElement>('button.nt__reessayer')!;
        expect(anneauxFocusVisible(reessayer)).toContain('2px solid var(--k-text-strong)');
      });

      it(`garde l’échec lisible (AA) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
        configurer();
        appliquerThemeDeTest(sombre);
        depot.boiteAppels.echouer(new EchecNotifications('HORS_LIGNE'));
        fixture.detectChanges();
        for (const selecteur of ['.nt__erreur-titre', '.nt__erreur-texte', 'button.nt__reessayer']) {
          const ratio = contrasteDe(rendu.querySelector<HTMLElement>(selecteur)!);
          expect(ratio).withContext(`${selecteur} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
        }
      });
    }
  });
});
