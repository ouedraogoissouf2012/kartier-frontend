import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { EchecNotifications } from '../domain/models/echec-notifications.model';
import { NotificationRecue } from '../domain/models/notification-recue.model';
import { NOTIFICATIONS_REPOSITORY } from '../domain/repositories/notifications.repositories';
import { NotificationsRepositoryFactice } from '../testing/doubles-notifications';
import { uneNotification } from '../testing/donnees';
import { CompteurNotifications } from './compteur-notifications';
import { ResultatAction } from './libelles-notifications';
import { EtatBoite, SuiviNotifications } from './suivi-notifications';

describe('SuiviNotifications', () => {
  let depot: NotificationsRepositoryFactice;
  let compteur: jasmine.SpyObj<Pick<CompteurNotifications, 'actualiser'>>;
  let injecteur: EnvironmentInjector;
  let suivi: SuiviNotifications;
  let resultats: ResultatAction[];
  let detruit: boolean;

  const deuxNonLues: readonly NotificationRecue[] = [
    uneNotification({ id: 'a', lue: false }),
    uneNotification({ id: 'b', lue: true }),
    uneNotification({ id: 'c', lue: false }),
  ];
  const toutesLues: readonly NotificationRecue[] = [uneNotification({ id: 'a', lue: true })];

  beforeEach(() => {
    depot = new NotificationsRepositoryFactice();
    compteur = jasmine.createSpyObj<Pick<CompteurNotifications, 'actualiser'>>('CompteurNotifications', ['actualiser']);
    injecteur = createEnvironmentInjector(
      [
        SuiviNotifications,
        { provide: NOTIFICATIONS_REPOSITORY, useValue: depot },
        { provide: CompteurNotifications, useValue: compteur },
      ],
      TestBed.inject(EnvironmentInjector),
    );
    suivi = injecteur.get(SuiviNotifications);
    resultats = [];
    suivi.resultats.subscribe((r) => resultats.push(r));
    detruit = false;
  });

  afterEach(() => {
    if (!detruit) injecteur.destroy();
  });

  const chargee = (notifications: readonly NotificationRecue[], operation = 'aucune'): EtatBoite =>
    ({ statut: 'chargee', notifications, operation }) as EtatBoite;

  /** Boîte affichée avec ces notifications, compteur remis à zéro. */
  function afficher(notifications: readonly NotificationRecue[]): void {
    suivi.charger();
    depot.boiteAppels.repondre(notifications);
    compteur.actualiser.calls.reset();
  }

  describe('premier chargement', () => {
    it('est en chargement, sans rien demander, tant que la page ne l’a pas lancé', () => {
      expect(suivi.etat()).toEqual({ statut: 'chargement' });
      expect(depot.boiteAppels.nombre).toBe(0);
    });

    it('lit la boîte puis l’affiche dans l’ordre du serveur, et fait relire la pastille (même vérité des deux côtés)', () => {
      suivi.charger();
      expect(depot.boiteAppels.nombre).toBe(1);
      expect(suivi.etat()).toEqual({ statut: 'chargement' });
      expect(compteur.actualiser).not.toHaveBeenCalled();
      depot.boiteAppels.repondre(deuxNonLues);
      expect(suivi.etat()).toEqual(chargee(deuxNonLues));
      expect(compteur.actualiser).toHaveBeenCalledTimes(1);
      expect(resultats).withContext('un chargement n’est pas une action à annoncer').toEqual([]);
    });

    it('une boîte vide est une boîte chargée, pas un échec', () => {
      suivi.charger();
      depot.boiteAppels.repondre([]);
      expect(suivi.etat()).toEqual(chargee([]));
    });

    it('un échec est un état à part, avec sa nature (jamais une boîte vide), et la pastille n’est pas relue', () => {
      suivi.charger();
      depot.boiteAppels.echouer(new EchecNotifications('HORS_LIGNE'));
      expect(suivi.etat()).toEqual({ statut: 'echec', nature: 'HORS_LIGNE' });
      expect(compteur.actualiser).not.toHaveBeenCalled();
    });

    it('une erreur inattendue est un échec INCONNUE', () => {
      suivi.charger();
      depot.boiteAppels.echouer(new Error('boum'));
      expect(suivi.etat()).toEqual({ statut: 'echec', nature: 'INCONNUE' });
    });

    it('« Réessayer » après un échec relance la lecture, en chargement', () => {
      suivi.charger();
      depot.boiteAppels.echouer(new EchecNotifications('INCONNUE'));
      suivi.charger();
      expect(depot.boiteAppels.nombre).toBe(2);
      expect(suivi.etat()).toEqual({ statut: 'chargement' });
      depot.boiteAppels.repondre(toutesLues);
      expect(suivi.etat()).toEqual(chargee(toutesLues));
    });

    it('est sans effet pendant un chargement et une fois la boîte affichée (c’est le rôle d’« Actualiser »)', () => {
      suivi.charger();
      suivi.charger();
      expect(depot.boiteAppels.nombre).toBe(1);
      depot.boiteAppels.repondre(toutesLues);
      suivi.charger();
      expect(depot.boiteAppels.nombre).toBe(1);
      expect(suivi.etat()).toEqual(chargee(toutesLues));
    });
  });

  describe('actualiser', () => {
    it('relit la boîte sans la masquer, puis affiche la nouvelle et fait relire la pastille', () => {
      afficher(toutesLues);
      suivi.actualiser();
      expect(depot.boiteAppels.nombre).toBe(2);
      expect(suivi.etat()).toEqual(chargee(toutesLues, 'actualisation'));
      depot.boiteAppels.repondre(deuxNonLues);
      expect(suivi.etat()).toEqual(chargee(deuxNonLues));
      expect(compteur.actualiser).toHaveBeenCalledTimes(1);
      expect(resultats).toEqual([{ action: 'actualisation', issue: 'reussie' }]);
    });

    it('en cas d’échec, la liste affichée reste et l’échec est rendu', () => {
      afficher(deuxNonLues);
      suivi.actualiser();
      depot.boiteAppels.echouer(new EchecNotifications('HORS_LIGNE'));
      expect(suivi.etat()).toEqual(chargee(deuxNonLues));
      expect(resultats).toEqual([{ action: 'actualisation', issue: 'echouee', nature: 'HORS_LIGNE' }]);
      expect(compteur.actualiser).not.toHaveBeenCalled();
    });

    it('est sans effet avant l’affichage, après un échec et pendant une autre opération', () => {
      suivi.actualiser();
      expect(depot.boiteAppels.nombre).toBe(0);
      suivi.charger();
      suivi.actualiser();
      expect(depot.boiteAppels.nombre).toBe(1);
      depot.boiteAppels.echouer(new EchecNotifications('INCONNUE'));
      suivi.actualiser();
      expect(depot.boiteAppels.nombre).toBe(1);

      suivi.charger();
      depot.boiteAppels.repondre(deuxNonLues);
      suivi.actualiser();
      suivi.actualiser();
      expect(depot.boiteAppels.nombre).withContext('une actualisation à la fois').toBe(3);
      suivi.toutMarquerLu();
      expect(depot.marquerToutesLuesAppels.nombre).withContext('pas de marquage pendant une actualisation').toBe(0);
    });
  });

  describe('toutMarquerLu', () => {
    it('marque sur le serveur, puis dans la liste affichée ; annonce la réussite et fait relire la pastille', () => {
      afficher(deuxNonLues);
      suivi.toutMarquerLu();
      expect(depot.marquerToutesLuesAppels.nombre).toBe(1);
      expect(suivi.etat()).toEqual(chargee(deuxNonLues, 'marquage'));
      depot.marquerToutesLuesAppels.repondre(undefined);
      const etat = suivi.etat();
      expect(etat.statut === 'chargee' && etat.notifications.every((n) => n.lue)).toBeTrue();
      expect(etat.statut === 'chargee' && etat.notifications.map((n) => n.id)).toEqual(['a', 'b', 'c']);
      expect(compteur.actualiser).toHaveBeenCalledTimes(1);
      expect(resultats).toEqual([{ action: 'marquage', issue: 'reussie' }]);
    });

    it('relit ensuite la boîte sans bruit : une notification arrivée entre-temps (marquée lue par le serveur) apparaît', () => {
      afficher(deuxNonLues);
      suivi.toutMarquerLu();
      depot.marquerToutesLuesAppels.repondre(undefined);
      expect(depot.boiteAppels.nombre).withContext('relecture après le marquage').toBe(2);
      const etat = suivi.etat();
      expect(etat.statut === 'chargee' && etat.operation).toBe('actualisation');
      const relue = [uneNotification({ id: 'nouvelle', lue: true }), ...deuxNonLues.map((n) => ({ ...n, lue: true }))];
      depot.boiteAppels.repondre(relue);
      expect(suivi.etat()).toEqual(chargee(relue));
      expect(compteur.actualiser).toHaveBeenCalledTimes(2);
      expect(resultats).withContext('la relecture n’est pas annoncée').toEqual([{ action: 'marquage', issue: 'reussie' }]);
    });

    it('si la relecture échoue, la liste marquée reste, sans annonce d’échec (le marquage, lui, a réussi)', () => {
      afficher(deuxNonLues);
      suivi.toutMarquerLu();
      depot.marquerToutesLuesAppels.repondre(undefined);
      depot.boiteAppels.echouer(new EchecNotifications('HORS_LIGNE'));
      const etat = suivi.etat();
      expect(etat.statut).toBe('chargee');
      expect(etat.statut === 'chargee' && etat.operation).toBe('aucune');
      expect(etat.statut === 'chargee' && etat.notifications.every((n) => n.lue)).toBeTrue();
      expect(resultats).toEqual([{ action: 'marquage', issue: 'reussie' }]);
    });

    it('en cas d’échec, rien n’est marqué, l’échec est rendu et la pastille n’est pas relue', () => {
      afficher(deuxNonLues);
      suivi.toutMarquerLu();
      depot.marquerToutesLuesAppels.echouer(new EchecNotifications('INCONNUE'));
      expect(suivi.etat()).toEqual(chargee(deuxNonLues));
      expect(resultats).toEqual([{ action: 'marquage', issue: 'echouee', nature: 'INCONNUE' }]);
      expect(compteur.actualiser).not.toHaveBeenCalled();
      expect(depot.boiteAppels.nombre).withContext('aucune relecture après un échec').toBe(1);
    });

    it('est sans effet quand tout est lu, avant l’affichage, et pendant une autre opération (un second clic n’envoie rien)', () => {
      suivi.toutMarquerLu();
      afficher(toutesLues);
      suivi.toutMarquerLu();
      expect(depot.marquerToutesLuesAppels.nombre).toBe(0);

      suivi.actualiser();
      depot.boiteAppels.repondre(deuxNonLues);
      suivi.toutMarquerLu();
      suivi.toutMarquerLu();
      expect(depot.marquerToutesLuesAppels.nombre).toBe(1);
      suivi.actualiser();
      expect(depot.boiteAppels.nombre).withContext('pas d’actualisation pendant un marquage').toBe(2);
    });

    it('ne change pas les notifications reçues (les objets du domaine restent intacts)', () => {
      const originales = deuxNonLues.map((n) => ({ ...n }));
      afficher(originales);
      suivi.toutMarquerLu();
      depot.marquerToutesLuesAppels.repondre(undefined);
      expect(originales.filter((n) => !n.lue).length).toBe(2);
    });
  });

  it('détruit pendant le premier chargement, il abandonne la lecture : rien n’est affiché ni relu ensuite', () => {
    suivi.charger();
    injecteur.destroy();
    detruit = true;
    depot.boiteAppels.repondre(deuxNonLues);
    expect(suivi.etat()).toEqual({ statut: 'chargement' });
    expect(compteur.actualiser).not.toHaveBeenCalled();
  });

  it('détruit (page quittée), il abandonne les appels en cours sans plus rien changer ni annoncer', () => {
    afficher(deuxNonLues);
    suivi.toutMarquerLu();
    const avant = suivi.etat();
    injecteur.destroy();
    detruit = true;
    depot.marquerToutesLuesAppels.repondre(undefined);
    expect(suivi.etat()).toBe(avant);
    expect(resultats).toEqual([]);
    expect(compteur.actualiser).not.toHaveBeenCalled();
  });
});
