import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { HORLOGE } from '../../../../core/temps/horloge';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { PlageCohortes } from '../../domain/models/plage-cohortes.model';
import { PlageCohortesComponent } from './plage-cohortes.component';

const ANNEE_2026: PlageCohortes = { depuis: { annee: 2026, numero: 1 }, jusqua: { annee: 2026, numero: 12 } };

describe('PlageCohortesComponent (filtre par période d’inscription)', () => {
  let fixture: ComponentFixture<PlageCohortesComponent>;
  let rendu: HTMLElement;
  let emises: PlageCohortes[];
  /** Instant présent du poste (substitut de l'horloge) : le 26/12/2026, sauf si un test le change. */
  let maintenant: Date;

  beforeEach(() => {
    maintenant = new Date(2026, 11, 26, 10, 0, 0);
    TestBed.configureTestingModule({
      imports: [PlageCohortesComponent],
      providers: [provideNoopAnimations(), { provide: HORLOGE, useValue: () => maintenant }],
    });
    fixture = TestBed.createComponent(PlageCohortesComponent);
    fixture.componentRef.setInput('plage', ANNEE_2026);
    emises = [];
    fixture.componentInstance.plageChange.subscribe((p) => emises.push(p));
    fixture.detectChanges();
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  const texte = (e: Element | null): string => (e?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const raccourcis = (): HTMLButtonElement[] => Array.from(rendu.querySelectorAll<HTMLButtonElement>('button.pc__raccourci'));
  const champ = (nom: 'depuis' | 'jusqua'): HTMLInputElement => rendu.querySelector<HTMLInputElement>(`input[name="${nom}"]`)!;
  const erreurs = (): string[] => Array.from(rendu.querySelectorAll('mat-error')).map((e) => texte(e));
  function saisir(nom: 'depuis' | 'jusqua', valeur: string): void {
    // Navigateur sans sélecteur de mois (Firefox, Safari) : un champ texte libre, que l'écran valide lui-même.
    fixture.componentInstance.formulaire.controls[nom].setValue(valeur);
    fixture.detectChanges();
  }
  function afficher(): void {
    rendu.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    fixture.detectChanges();
  }

  it('un groupe nommé : raccourcis, puis les deux mois de la plage affichée et « Afficher »', () => {
    expect(texte(rendu.querySelector('fieldset > legend'))).toBe('Période d’inscription');
    expect(raccourcis().map((b) => texte(b))).toEqual(['6 derniers mois', '12 derniers mois', '24 derniers mois']);
    expect(Array.from(rendu.querySelectorAll('mat-label')).map((l) => texte(l))).toEqual(['Premier mois', 'Dernier mois']);
    expect(champ('depuis').value).toBe('2026-01');
    expect(champ('jusqua').value).toBe('2026-12');
    expect(texte(rendu.querySelector('button[type="submit"]'))).toBe('Afficher');
  });

  it('des champs « mois » natifs, bornés comme le serveur (janvier 2000 au mois en cours), avec un exemple d’écriture', () => {
    for (const nom of ['depuis', 'jusqua'] as const) {
      expect(champ(nom).type).toBe('month');
      expect(champ(nom).min).toBe('2000-01');
      expect(champ(nom).max).toBe('2026-12');
      expect(champ(nom).placeholder).toBe('AAAA-MM');
    }
  });

  it('le raccourci qui correspond à la plage affichée est pressé (12 derniers mois jusqu’au mois en cours)', () => {
    expect(raccourcis().map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
    fixture.componentRef.setInput('plage', { depuis: { annee: 2026, numero: 1 }, jusqua: { annee: 2026, numero: 6 } });
    fixture.detectChanges();
    expect(raccourcis().map((b) => b.getAttribute('aria-pressed'))).withContext('six mois, mais pas jusqu’au mois en cours').toEqual(['false', 'false', 'false']);
  });

  it('un raccourci émet sa plage (jusqu’au mois en cours de l’horloge AU MOMENT du clic) et remplit les champs', () => {
    maintenant = new Date(2027, 0, 2, 9, 0, 0);
    raccourcis()[0].click();
    fixture.detectChanges();
    expect(emises).toEqual([{ depuis: { annee: 2026, numero: 8 }, jusqua: { annee: 2027, numero: 1 } }]);
    expect(champ('depuis').value).toBe('2026-08');
    expect(champ('jusqua').value).toBe('2027-01');
  });

  it('« Afficher » émet la plage saisie quand elle est valable', () => {
    saisir('depuis', '2025-06');
    saisir('jusqua', '2026-03');
    afficher();
    expect(emises).toEqual([{ depuis: { annee: 2025, numero: 6 }, jusqua: { annee: 2026, numero: 3 } }]);
    expect(erreurs()).toEqual([]);
  });

  it('Entrée dans un champ envoie le formulaire', () => {
    saisir('jusqua', '2026-11');
    champ('jusqua').form!.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();
    expect(emises).toEqual([{ depuis: { annee: 2026, numero: 1 }, jusqua: { annee: 2026, numero: 11 } }]);
  });

  it('une saisie refusée n’émet rien : message sous le champ fautif, champ invalide, focus sur le premier', () => {
    saisir('depuis', '2026-13');
    saisir('jusqua', '2027-01');
    afficher();
    expect(emises).toEqual([]);
    expect(erreurs()).toEqual(['Mois attendu au format AAAA-MM, par exemple 2026-01.']);
    expect(champ('depuis').getAttribute('aria-invalid')).toBe('true');
    expect(champ('jusqua').getAttribute('aria-invalid')).toBe('false');
    expect(document.activeElement).toBe(champ('depuis'));
  });

  it('les refus de bornes, chacun sous son champ (mêmes règles que le serveur)', () => {
    saisir('depuis', '2027-03');
    saisir('jusqua', '2027-02');
    afficher();
    const [erreurDepuis, erreurJusqua] = ['depuis', 'jusqua'].map((nom) =>
      texte(champ(nom as 'depuis' | 'jusqua').closest('mat-form-field')!.querySelector('mat-error')),
    );
    expect(erreurDepuis).toBe('Le premier mois doit précéder le dernier.');
    expect(erreurJusqua).toBe('Au plus le mois en cours (décembre 2026).');
    expect(champ('jusqua').getAttribute('aria-invalid')).toBe('true');

    saisir('depuis', '2024-01');
    saisir('jusqua', '2026-12');
    afficher();
    expect(erreurs()).toEqual(['Au plus 24 mois à la fois.']);
  });

  it('corriger un champ retire les messages (ils redeviennent vrais seulement à l’envoi suivant)', () => {
    saisir('depuis', '');
    afficher();
    expect(erreurs()).toEqual(['Indiquez un mois.']);
    saisir('depuis', '2026-02');
    expect(erreurs()).toEqual([]);
    expect(champ('depuis').getAttribute('aria-invalid')).toBe('false');
  });

  it('une nouvelle plage affichée (réponse du serveur) remplace la saisie et les messages', () => {
    saisir('depuis', 'n’importe quoi');
    afficher();
    fixture.componentRef.setInput('plage', { depuis: { annee: 2025, numero: 1 }, jusqua: { annee: 2025, numero: 12 } });
    fixture.detectChanges();
    expect(champ('depuis').value).toBe('2025-01');
    expect(champ('jusqua').value).toBe('2025-12');
    expect(erreurs()).toEqual([]);
  });

  for (const sombre of [false, true]) {
    it(`thème ${sombre ? 'sombre' : 'clair'} : raccourcis lisibles (AA), le pressé compris`, () => {
      appliquerThemeDeTest(sombre);
      fixture.detectChanges();
      for (const bouton of raccourcis()) {
        expect(contrasteDe(bouton)).withContext(texte(bouton)).toBeGreaterThanOrEqual(4.5);
      }
    });

    it(`thème ${sombre ? 'sombre' : 'clair'} : message d’erreur lisible (AA ; le rouge « warn » de Material n’y arrive pas en clair)`, () => {
      appliquerThemeDeTest(sombre);
      saisir('depuis', '');
      afficher();
      const erreur = rendu.querySelector<HTMLElement>('mat-error')!;
      expect(contrasteDe(erreur)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
