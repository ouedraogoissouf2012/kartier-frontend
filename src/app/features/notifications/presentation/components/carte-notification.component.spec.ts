import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Rgba, couleurCalculee, ratioContraste } from '../../../../core/theme/testing/contraste';
import { contrasteDe, fondEffectif } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { uneNotification } from '../../testing/donnees';
import { NotificationDatee } from '../regroupement-notifications';
import { CarteNotificationComponent } from './carte-notification.component';

const datee = (lue: boolean, surcharges: Partial<ReturnType<typeof uneNotification>> = {}): NotificationDatee => ({
  notification: uneNotification({ lue, ...surcharges }),
  horodatage: 'Vendredi, 09:30',
  datetime: '2026-12-25T09:30',
});

describe('CarteNotificationComponent', () => {
  let fixture: ComponentFixture<CarteNotificationComponent>;
  let rendu: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(CarteNotificationComponent);
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  function afficher(element: NotificationDatee): void {
    fixture.componentRef.setInput('element', element);
    fixture.detectChanges();
  }

  /** Texte d'un élément sans ses nœuds cachés aux lecteurs d'écran (ligatures d'icônes). */
  const texteLu = (element: Element): string => {
    const copie = element.cloneNode(true) as Element;
    copie.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    return (copie.textContent ?? '').replace(/\s+/g, ' ').trim();
  };

  it('montre le titre, le message complet et l’horodatage, avec une date lisible par la machine', () => {
    afficher(datee(true));
    expect(rendu.querySelector('.cn__titre')?.textContent?.trim()).toBe('Nouveau devis');
    expect(rendu.querySelector('.cn__message')?.textContent?.trim()).toBe(
      'Koffi vous propose un devis de 15 000 FCFA pour « Fuite sous l’évier ».',
    );
    const temps = rendu.querySelector('time.cn__date');
    expect(temps?.textContent?.trim()).toBe('Vendredi, 09:30');
    expect(temps?.getAttribute('datetime')).toBe('2026-12-25T09:30');
  });

  it('non lue : se distingue sans dépendre de la couleur seule (« Non lue » dit en tête, point, icône active)', () => {
    afficher(datee(false));
    const carte = rendu.querySelector('.cn')!;
    expect(carte.classList).toContain('cn--non-lue');
    expect(texteLu(carte).startsWith('Non lue : Nouveau devis')).withContext(texteLu(carte)).toBeTrue();
    expect(rendu.querySelector('.cn__point')?.getAttribute('aria-hidden')).toBe('true');
    expect(rendu.querySelector('.cn__icone mat-icon')?.textContent?.trim()).toBe('notifications_active');
    expect(getComputedStyle(rendu.querySelector('.cn__titre')!).fontWeight).toBe('700');
    expect(rendu.querySelector<HTMLElement>('.cn__masque')!.offsetParent).withContext('« Non lue » masqué reste dans la carte').toBe(carte);
  });

  it('lue : ni « Non lue », ni point, icône neutre, titre moins appuyé', () => {
    afficher(datee(true));
    const carte = rendu.querySelector('.cn')!;
    expect(carte.classList).not.toContain('cn--non-lue');
    expect(texteLu(carte)).not.toContain('Non lue');
    expect(rendu.querySelector('.cn__point')).toBeNull();
    expect(rendu.querySelector('.cn__icone mat-icon')?.textContent?.trim()).toBe('notifications_none');
    expect(getComputedStyle(rendu.querySelector('.cn__titre')!).fontWeight).toBe('600');
  });

  it('n’est pas interactive : le backend ne permet ni de marquer une seule notification (#76) ni de l’ouvrir', () => {
    afficher(datee(false));
    const carte = rendu.querySelector<HTMLElement>('.cn')!;
    expect(carte.getAttribute('tabindex')).toBeNull();
    expect(carte.getAttribute('role')).toBeNull();
    expect(rendu.querySelector('a, button, [tabindex]')).toBeNull();
    expect(getComputedStyle(carte).cursor).not.toBe('pointer');
  });

  it('ne déborde pas, même avec un titre ou un message sans espace (adresse, référence)', () => {
    const long = 'https://kartier.ci/demandes/7f1c2a4e-0000-4000-8000-000000000001/devis/15000FCFA-plomberie';
    rendu.style.display = 'block';
    rendu.style.width = '300px';
    afficher(datee(false, { titre: long, message: long }));
    const carte = rendu.querySelector<HTMLElement>('.cn')!;
    expect(carte.scrollWidth).toBeLessThanOrEqual(carte.clientWidth);
    for (const selecteur of ['.cn__titre', '.cn__message']) {
      const element = rendu.querySelector<HTMLElement>(selecteur)!;
      expect(element.scrollWidth).withContext(selecteur).toBeLessThanOrEqual(element.clientWidth);
    }
  });

  for (const sombre of [false, true]) {
    for (const lue of [false, true]) {
      it(`textes lisibles (AA) en thème ${sombre ? 'sombre' : 'clair'}, notification ${lue ? 'lue' : 'non lue'}`, () => {
        appliquerThemeDeTest(sombre);
        afficher(datee(lue));
        for (const selecteur of ['.cn__titre', '.cn__message', '.cn__date']) {
          const ratio = contrasteDe(rendu.querySelector<HTMLElement>(selecteur)!);
          expect(ratio).withContext(`${selecteur} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
        }
      });

      it(`icône visible (≥ 3:1 sur sa tuile) en thème ${sombre ? 'sombre' : 'clair'}, notification ${lue ? 'lue' : 'non lue'}`, () => {
        appliquerThemeDeTest(sombre);
        afficher(datee(lue));
        const icone = rendu.querySelector<HTMLElement>('.cn__icone mat-icon')!;
        const ratio = contrasteDe(icone);
        expect(ratio).withContext(`${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(3);
      });
    }

    it(`le point « non lue » se voit (≥ 3:1 sur la carte) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      afficher(datee(false));
      const point = rendu.querySelector<HTMLElement>('.cn__point')!;
      const lire = (c: string): Rgba => couleurCalculee(c);
      const ratio = ratioContraste(lire(getComputedStyle(point).backgroundColor), fondEffectif(point.parentElement!));
      expect(ratio).withContext(`${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(3);
    });
  }
});
