import { ComponentFixture, TestBed } from '@angular/core/testing';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { SegmentCohortes } from '../../domain/models/cohortes.model';
import { SegmentCohortesComponent } from './segment-cohortes.component';

describe('SegmentCohortesComponent (filtre par type d’utilisateur)', () => {
  let fixture: ComponentFixture<SegmentCohortesComponent>;
  let rendu: HTMLElement;
  let emis: SegmentCohortes[];

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [SegmentCohortesComponent] });
    fixture = TestBed.createComponent(SegmentCohortesComponent);
    fixture.componentRef.setInput('segment', 'ensemble');
    fixture.componentRef.setInput('inscrits', { ensemble: 15, clients: 13, prestataires: 2 });
    emis = [];
    fixture.componentInstance.segmentChange.subscribe((s) => emis.push(s));
    fixture.detectChanges();
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  const texte = (e: Element): string => (e.textContent ?? '').replace(/\s+/g, ' ').trim();
  const boutons = (): HTMLButtonElement[] => Array.from(rendu.querySelectorAll<HTMLButtonElement>('button.sc__bouton'));

  it('un groupe nommé de trois boutons à bascule, avec les inscrits de la plage de chacun', () => {
    expect(texte(rendu.querySelector('fieldset > legend')!)).toBe('Type d’utilisateur');
    expect(boutons().map(texte)).toEqual(['Tous (15)', 'Clients (13)', 'Prestataires (2)']);
    expect(boutons().every((b) => b.type === 'button')).toBeTrue();
  });

  it('le segment choisi est « pressé » (aria-pressed), les autres non', () => {
    expect(boutons().map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false']);
    fixture.componentRef.setInput('segment', 'prestataires');
    fixture.detectChanges();
    expect(boutons().map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true']);
  });

  it('choisir un autre segment l’émet ; le segment déjà choisi n’émet rien', () => {
    boutons()[1].click();
    boutons()[0].click();
    expect(emis).toEqual(['clients']);
  });

  it('sans cohortes reçues : aucun nombre (« (0) » ferait croire à une plage sans inscrit)', () => {
    fixture.componentRef.setInput('inscrits', null);
    fixture.detectChanges();
    expect(boutons().map(texte)).toEqual(['Tous', 'Clients', 'Prestataires']);
  });

  for (const sombre of [false, true]) {
    it(`thème ${sombre ? 'sombre' : 'clair'} : libellés lisibles (AA), choisi ou non`, () => {
      appliquerThemeDeTest(sombre);
      fixture.componentRef.setInput('segment', 'clients');
      fixture.detectChanges();
      for (const bouton of boutons()) {
        expect(contrasteDe(bouton)).withContext(texte(bouton)).toBeGreaterThanOrEqual(4.5);
      }
      const choisi = getComputedStyle(boutons()[1]).backgroundColor;
      expect(choisi).withContext('le choix se voit aussi à son fond').not.toBe(getComputedStyle(boutons()[0]).backgroundColor);
    });
  }
});
