import { DOCUMENT } from '@angular/common';
import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed, discardPeriodicTasks, fakeAsync, tick } from '@angular/core/testing';
import { Subscription } from 'rxjs';
import { PERIODE_SONDAGE_NOTIFICATIONS_MS, SondageNotifications } from './sondage-notifications';

/** Document dont le test fixe la visibilité (onglet affiché ou en arrière-plan), et qui compte ses écouteurs. */
class DocumentFactice extends EventTarget {
  visibilityState: string = 'visible';
  ecouteurs = 0;

  override addEventListener(...args: Parameters<EventTarget['addEventListener']>): void {
    if (args[0] === 'visibilitychange') this.ecouteurs++;
    super.addEventListener(...args);
  }

  override removeEventListener(...args: Parameters<EventTarget['removeEventListener']>): void {
    if (args[0] === 'visibilitychange') this.ecouteurs--;
    super.removeEventListener(...args);
  }

  devenir(etat: string): void {
    this.visibilityState = etat;
    this.dispatchEvent(new Event('visibilitychange'));
  }
}

describe('SondageNotifications', () => {
  const P = PERIODE_SONDAGE_NOTIFICATIONS_MS;
  let doc: DocumentFactice;
  let sondage: SondageNotifications;
  let signaux: number;
  let abonnement: Subscription;

  function creer(visibilite: string): void {
    doc = new DocumentFactice();
    doc.visibilityState = visibilite;
    const injecteur = createEnvironmentInjector(
      [{ provide: DOCUMENT, useValue: doc }, SondageNotifications],
      TestBed.inject(EnvironmentInjector),
    );
    sondage = injecteur.get(SondageNotifications);
    signaux = 0;
    abonnement = sondage.signaux().subscribe(() => signaux++);
  }

  afterEach(() => abonnement?.unsubscribe());

  it('relit au plus une fois par minute : un sondage borné, jamais agressif', () => {
    expect(P).toBe(60_000);
  });

  it('onglet affiché : un signal par période, aucun avant la fin de la première', fakeAsync(() => {
    creer('visible');
    expect(signaux).withContext('le chargement initial est fait par le compteur lui-même').toBe(0);
    tick(P - 1);
    expect(signaux).toBe(0);
    tick(1);
    expect(signaux).toBe(1);
    tick(P);
    expect(signaux).toBe(2);
    tick(3 * P);
    expect(signaux).toBe(5);
    abonnement.unsubscribe();
    discardPeriodicTasks();
  }));

  it('onglet en arrière-plan : aucun signal, quelle que soit la durée', fakeAsync(() => {
    creer('hidden');
    tick(30 * P);
    expect(signaux).toBe(0);
    abonnement.unsubscribe();
  }));

  it('au retour sur l’onglet : un signal tout de suite (rattrapage), puis un par période', fakeAsync(() => {
    creer('hidden');
    tick(5 * P);
    doc.devenir('visible');
    tick(0);
    expect(signaux).toBe(1);
    tick(P);
    expect(signaux).toBe(2);
    abonnement.unsubscribe();
    discardPeriodicTasks();
  }));

  it('l’onglet passe en arrière-plan : le sondage s’arrête, puis reprend au retour', fakeAsync(() => {
    creer('visible');
    tick(P);
    expect(signaux).toBe(1);
    doc.devenir('hidden');
    tick(10 * P);
    expect(signaux).withContext('aucun signal en arrière-plan').toBe(1);
    doc.devenir('visible');
    tick(0);
    expect(signaux).toBe(2);
    tick(P / 2);
    expect(signaux).withContext('la période repart du retour').toBe(2);
    tick(P / 2);
    expect(signaux).toBe(3);
    abonnement.unsubscribe();
    discardPeriodicTasks();
  }));

  it('un événement sans changement de visibilité ne relance pas la période', fakeAsync(() => {
    creer('visible');
    tick(P / 2);
    doc.devenir('visible');
    tick(0);
    expect(signaux).withContext('pas de rattrapage : l’onglet était déjà affiché').toBe(0);
    tick(P / 2);
    expect(signaux).toBe(1);
    abonnement.unsubscribe();
    discardPeriodicTasks();
  }));

  it('tout état autre que « visible » (prerender) compte comme arrière-plan', fakeAsync(() => {
    creer('prerender');
    tick(3 * P);
    expect(signaux).toBe(0);
    abonnement.unsubscribe();
  }));

  it('désabonné, il ne sonde plus et retire son écouteur de visibilité', fakeAsync(() => {
    creer('visible');
    expect(doc.ecouteurs).toBe(1);
    abonnement.unsubscribe();
    expect(doc.ecouteurs).toBe(0);
    tick(5 * P);
    expect(signaux).toBe(0);
  }));
});
