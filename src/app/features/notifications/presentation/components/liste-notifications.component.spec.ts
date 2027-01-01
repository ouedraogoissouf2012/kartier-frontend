import { ComponentFixture, TestBed } from '@angular/core/testing';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { uneNotification } from '../../testing/donnees';
import { GroupeNotifications } from '../regroupement-notifications';
import { ListeNotificationsComponent } from './liste-notifications.component';

const element = (id: string, horodatage: string) => ({
  notification: uneNotification({ id, titre: `Titre ${id}` }),
  horodatage,
  datetime: '2026-12-26T09:30',
});

const GROUPES: readonly GroupeNotifications[] = [
  { libelle: 'Aujourd’hui', elements: [element('a', '09:30'), element('b', '08:00')] },
  { libelle: 'Hier', elements: [element('c', '18:00')] },
];

describe('ListeNotificationsComponent', () => {
  let fixture: ComponentFixture<ListeNotificationsComponent>;
  let rendu: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(ListeNotificationsComponent);
    rendu = fixture.nativeElement;
    fixture.componentRef.setInput('groupes', GROUPES);
    fixture.detectChanges();
  });

  afterEach(() => appliquerThemeDeTest(false));

  it('titre chaque rubrique (titre de niveau 2 sous le titre de la page), dans l’ordre', () => {
    const titres = Array.from(rendu.querySelectorAll('h2.ln__titre')).map((t) => t.textContent?.trim());
    expect(titres).toEqual(['Aujourd’hui', 'Hier']);
  });

  it('présente les notifications de chaque rubrique en liste, dans l’ordre', () => {
    const listes = rendu.querySelectorAll('ul.ln__liste');
    expect(listes.length).toBe(2);
    const titresDe = (liste: Element): string[] =>
      Array.from(liste.querySelectorAll(':scope > li .cn__titre')).map((t) => (t.textContent ?? '').replace('Non lue : ', '').trim());
    expect(titresDe(listes[0])).toEqual(['Titre a', 'Titre b']);
    expect(titresDe(listes[1])).toEqual(['Titre c']);
  });

  it('suit les changements de la liste (rubrique ajoutée, notification marquée lue)', () => {
    fixture.componentRef.setInput('groupes', [
      { libelle: 'Aujourd’hui', elements: [{ ...element('a', '09:30'), notification: uneNotification({ id: 'a', lue: true }) }] },
    ]);
    fixture.detectChanges();
    expect(rendu.querySelectorAll('h2.ln__titre').length).toBe(1);
    expect(rendu.querySelector('.cn--non-lue')).toBeNull();
  });

  for (const sombre of [false, true]) {
    it(`garde les titres de rubrique lisibles (AA) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      const ratio = contrasteDe(rendu.querySelector<HTMLElement>('h2.ln__titre')!);
      expect(ratio).withContext(`${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
    });
  }
});
