import { ComponentFixture, TestBed } from '@angular/core/testing';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { retentionAoutSeptembre } from '../../testing/donnees-cohortes';
import { ResumeCohortesComponent } from './resume-cohortes.component';

describe('ResumeCohortesComponent', () => {
  let fixture: ComponentFixture<ResumeCohortesComponent>;
  let rendu: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ResumeCohortesComponent] });
    fixture = TestBed.createComponent(ResumeCohortesComponent);
    fixture.componentRef.setInput('retention', retentionAoutSeptembre());
    fixture.detectChanges();
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  const texte = (e: Element | null): string => (e?.textContent ?? '').replace(/\s/g, ' ').replace(/\s+/g, ' ').trim();

  it('les inscrits de la plage par type d’utilisateur, puis la fraîcheur du calcul (cache d’une heure du serveur)', () => {
    expect(texte(rendu.querySelector('.rc__inscrits'))).toBe('15 inscrits d’août 2026 à septembre 2026 : 13 clients et 2 prestataires.');
    expect(texte(rendu.querySelector('.rc__fraicheur'))).toBe('Calculée le 25/12/2026 à 10:00 · mise à jour au plus tôt à 11:00');
  });

  for (const sombre of [false, true]) {
    it(`thème ${sombre ? 'sombre' : 'clair'} : textes AA`, () => {
      appliquerThemeDeTest(sombre);
      for (const element of Array.from(rendu.querySelectorAll<HTMLElement>('p'))) {
        expect(contrasteDe(element)).withContext(texte(element)).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
