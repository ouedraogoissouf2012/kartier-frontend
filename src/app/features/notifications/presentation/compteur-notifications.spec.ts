import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { EchecNotifications } from '../domain/models/echec-notifications.model';
import { NOTIFICATIONS_REPOSITORY, SIGNAUX_NOTIFICATIONS } from '../domain/repositories/notifications.repositories';
import { NotificationsRepositoryFactice, SignauxNotificationsFactices } from '../testing/doubles-notifications';
import { CompteurNotifications } from './compteur-notifications';

describe('CompteurNotifications', () => {
  let depot: NotificationsRepositoryFactice;
  let signaux: SignauxNotificationsFactices;
  let injecteur: EnvironmentInjector;
  let compteur: CompteurNotifications;
  let detruit: boolean;

  beforeEach(() => {
    detruit = false;
    depot = new NotificationsRepositoryFactice();
    signaux = new SignauxNotificationsFactices();
    injecteur = createEnvironmentInjector(
      [
        CompteurNotifications,
        { provide: NOTIFICATIONS_REPOSITORY, useValue: depot },
        { provide: SIGNAUX_NOTIFICATIONS, useValue: signaux },
      ],
      TestBed.inject(EnvironmentInjector),
    );
    compteur = injecteur.get(CompteurNotifications);
  });

  afterEach(() => {
    if (!detruit) injecteur.destroy();
  });

  const lectures = (): number => depot.nombreNonLuesAppels.nombre;

  it('lit le nombre de non lues dès sa création, et ne montre rien tant qu’il est inconnu', () => {
    expect(lectures()).toBe(1);
    expect(compteur.nonLues()).toBeNull();
    depot.nombreNonLuesAppels.repondre(3);
    expect(compteur.nonLues()).toBe(3);
  });

  it('ne charge jamais la liste : la pastille ne lit que le compteur', () => {
    compteur.actualiser();
    signaux.emettre();
    expect(depot.boiteAppels.nombre).toBe(0);
    expect(depot.marquerToutesLuesAppels.nombre).toBe(0);
  });

  it('relit à chaque signal (sondage aujourd’hui, Push demain)', () => {
    depot.nombreNonLuesAppels.repondre(1);
    signaux.emettre();
    expect(lectures()).toBe(2);
    depot.nombreNonLuesAppels.repondre(2);
    expect(compteur.nonLues()).toBe(2);
  });

  it('relit à la demande (après « Tout marquer comme lu », le serveur fait foi)', () => {
    depot.nombreNonLuesAppels.repondre(4);
    compteur.actualiser();
    expect(lectures()).toBe(2);
    depot.nombreNonLuesAppels.repondre(0);
    expect(compteur.nonLues()).toBe(0);
  });

  it('seule la dernière lecture demandée compte : une réponse plus ancienne qui arrive après est ignorée', () => {
    depot.nombreNonLuesAppels.repondre(3, 0);
    signaux.emettre(); // lecture 1, partie avant le marquage
    compteur.actualiser(); // lecture 2, demandée après « Tout marquer comme lu »
    depot.nombreNonLuesAppels.repondre(0, 2);
    depot.nombreNonLuesAppels.repondre(3, 1); // réponse périmée, arrivée en retard
    expect(compteur.nonLues()).toBe(0);
  });

  it('une lecture plus ancienne qui répond AVANT la dernière demandée est ignorée aussi (elle est abandonnée)', () => {
    depot.nombreNonLuesAppels.repondre(3, 0);
    signaux.emettre();
    compteur.actualiser();
    depot.nombreNonLuesAppels.repondre(7, 1);
    expect(compteur.nonLues()).withContext('lecture 1 abandonnée').toBe(3);
    depot.nombreNonLuesAppels.repondre(0, 2);
    expect(compteur.nonLues()).toBe(0);
  });

  it('un échec n’affiche rien de nouveau : la dernière valeur connue reste, et les lectures suivantes ont lieu', () => {
    depot.nombreNonLuesAppels.repondre(3);
    signaux.emettre();
    depot.nombreNonLuesAppels.echouer(new EchecNotifications('HORS_LIGNE'));
    expect(compteur.nonLues()).toBe(3);
    signaux.emettre();
    expect(lectures()).withContext('le suivi survit à un échec').toBe(3);
    depot.nombreNonLuesAppels.repondre(5);
    expect(compteur.nonLues()).toBe(5);
  });

  it('un échec au tout premier chargement laisse la pastille vide (inconnu, pas zéro)', () => {
    depot.nombreNonLuesAppels.echouer(new EchecNotifications('INCONNUE'));
    expect(compteur.nonLues()).toBeNull();
  });

  it('détruit avec son injecteur (la coque) : il n’écoute plus les signaux et ne lit plus rien', () => {
    expect(signaux.ecoutes).toBeTrue();
    injecteur.destroy();
    detruit = true;
    expect(signaux.ecoutes).toBeFalse();
    compteur.actualiser();
    signaux.emettre();
    expect(lectures()).toBe(1);
  });
});
