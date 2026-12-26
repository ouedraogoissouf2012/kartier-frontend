import { Provider, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Rgba, couleurCalculee, ratioContraste } from '../../../core/theme/testing/contraste';
import { fondEffectif } from '../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../core/theme/testing/theme-de-test';
import { EchecNotifications } from '../domain/models/echec-notifications.model';
import { NOTIFICATIONS_REPOSITORY, SIGNAUX_NOTIFICATIONS } from '../domain/repositories/notifications.repositories';
import { NotificationsRepositoryFactice, SignauxNotificationsFactices } from './doubles-notifications';

/** Ports des notifications liés à des doubles (une coque en a besoin : elle lit le nombre de non lues). */
export function doublesNotifications(
  depot = new NotificationsRepositoryFactice(),
  signaux = new SignauxNotificationsFactices(),
): Provider[] {
  return [
    { provide: NOTIFICATIONS_REPOSITORY, useValue: depot },
    { provide: SIGNAUX_NOTIFICATIONS, useValue: signaux },
  ];
}

/**
 * Comportement commun aux trois coques (client, prestataire, administration) : pastille du nombre de non lues dans le
 * lien « Notifications », annonce des arrivées, compteur qui vit et meurt avec la coque. Une seule source de tests,
 * appelée par la spec de chaque coque.
 */
export function decrirePastilleDeCoque(nom: string, coque: Type<unknown>, role: string, chemin: string): void {
  describe(`${nom} — pastille des notifications (#10)`, () => {
    let fixture: ComponentFixture<unknown>;
    let rendu: HTMLElement;
    let depot: NotificationsRepositoryFactice;
    let signaux: SignauxNotificationsFactices;

    beforeEach(() => {
      localStorage.setItem('kartier_user', JSON.stringify({ id: 'u1', nom: 'Awa', role }));
      depot = new NotificationsRepositoryFactice();
      signaux = new SignauxNotificationsFactices();
      TestBed.configureTestingModule({
        imports: [coque],
        providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), ...doublesNotifications(depot, signaux)],
      });
      fixture = TestBed.createComponent(coque);
      fixture.detectChanges();
      rendu = fixture.nativeElement;
    });

    afterEach(() => {
      appliquerThemeDeTest(false);
      localStorage.removeItem('kartier_user');
    });

    const lien = (): HTMLAnchorElement => {
      const trouve = Array.from(rendu.querySelectorAll<HTMLAnchorElement>('nav a')).find((a) => a.getAttribute('href') === chemin);
      if (trouve === undefined) {
        throw new Error(`Aucun lien vers ${chemin} dans le menu.`);
      }
      return trouve;
    };
    const chiffre = (): HTMLElement | null => lien().querySelector('.pnl__chiffre');
    /** Nom du lien tel qu'un lecteur d'écran le lit (sans ligature d'icône ni chiffre caché). */
    const nomLu = (): string => {
      const copie = lien().cloneNode(true) as Element;
      copie.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
      return (copie.textContent ?? '').replace(/\s+/g, ' ').trim();
    };
    const annonce = (): string => rendu.querySelector('app-annonce-non-lues [role="status"]')?.textContent?.trim() ?? '';
    const recevoir = (nombre: number): void => {
      depot.nombreNonLuesAppels.repondre(nombre);
      fixture.detectChanges();
    };

    it('propose « Notifications » dans le menu', () => {
      expect(lien().textContent).toContain('Notifications');
    });

    it('lit le nombre de non lues dès l’ouverture, une seule fois, sans charger la liste', () => {
      expect(depot.nombreNonLuesAppels.nombre).toBe(1);
      expect(depot.boiteAppels.nombre).toBe(0);
      expect(chiffre()).withContext('rien tant que le nombre est inconnu').toBeNull();
    });

    it('montre le nombre dans le lien, et le dit aux lecteurs d’écran : « Notifications, 3 non lues »', () => {
      recevoir(3);
      expect(chiffre()?.textContent?.trim()).toBe('3');
      expect(nomLu()).toBe('Notifications, 3 non lues');
    });

    it('le texte masqué de la pastille reste dans le lien (il défile avec le menu, sans faire déborder la page)', () => {
      recevoir(3);
      const masque = lien().querySelector<HTMLElement>('.pnl__masque')!;
      expect(lien().contains(masque.offsetParent)).toBeTrue();
    });

    it('ne montre rien quand tout est lu, ni après un échec de lecture', () => {
      recevoir(0);
      expect(chiffre()).toBeNull();
      expect(nomLu()).toBe('Notifications');
      signaux.emettre();
      depot.nombreNonLuesAppels.echouer(new EchecNotifications('HORS_LIGNE'));
      fixture.detectChanges();
      expect(chiffre()).toBeNull();
    });

    it('relit à chaque signal et annonce poliment une arrivée, hors du lien', () => {
      recevoir(1);
      expect(annonce()).toBe('');
      signaux.emettre();
      recevoir(2);
      expect(chiffre()?.textContent?.trim()).toBe('2');
      expect(annonce()).toBe('Nouvelle notification : 2 non lues.');
      expect(lien().querySelector('[role="status"]')).withContext('la zone d’annonce n’est pas dans le lien').toBeNull();
    });

    it('arrête de lire quand la coque est détruite (déconnexion) : le compteur vit et meurt avec elle', () => {
      expect(signaux.ecoutes).toBeTrue();
      fixture.destroy();
      expect(signaux.ecoutes).toBeFalse();
      signaux.emettre();
      expect(depot.nombreNonLuesAppels.nombre).toBe(1);
    });

    it('une nouvelle coque (nouvelle session) repart d’un nombre inconnu, jamais de celui de la précédente', () => {
      recevoir(5);
      fixture.destroy();
      const nouvelle = TestBed.createComponent(coque);
      nouvelle.detectChanges();
      const lienNeuf = Array.from((nouvelle.nativeElement as HTMLElement).querySelectorAll('nav a')).find(
        (a) => a.getAttribute('href') === chemin,
      )!;
      expect(lienNeuf.querySelector('.pnl__chiffre')).toBeNull();
      expect(depot.nombreNonLuesAppels.nombre).toBe(2);
    });

    for (const sombre of [false, true]) {
      it(`la pastille se détache du menu (≥ 3:1) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
        appliquerThemeDeTest(sombre);
        recevoir(4);
        const pastille = chiffre()!;
        const lire = (c: string): Rgba => couleurCalculee(c);
        const ratio = ratioContraste(lire(getComputedStyle(pastille).backgroundColor), fondEffectif(lien()));
        expect(ratio).withContext(`${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(3);
      });
    }
  });
}
