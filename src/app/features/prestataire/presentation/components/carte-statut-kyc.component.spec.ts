import { ComponentFixture, TestBed } from '@angular/core/testing';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { DossierKyc } from '../../domain/models/verification.model';
import { MOTIF_REFUS, unDossierEnAttente, unDossierKyc, unDossierRefuse, unDossierValide } from '../../testing/donnees';
import { CarteStatutKycComponent } from './carte-statut-kyc.component';

describe('CarteStatutKycComponent', () => {
  let fixture: ComponentFixture<CarteStatutKycComponent>;
  let rendu: HTMLElement;

  const afficher = (dossier: DossierKyc): void => {
    fixture.componentRef.setInput('dossier', dossier);
    fixture.detectChanges();
  };
  const texte = (selecteur: string): string => rendu.querySelector(selecteur)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  beforeEach(() => {
    fixture = TestBed.createComponent(CarteStatutKycComponent);
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  it('titre la carte par le statut, en titre de niveau 2 relié à la section', () => {
    afficher(unDossierEnAttente());
    const titre = rendu.querySelector('h2')!;
    expect(titre.textContent?.trim()).toBe('Vérification en cours');
    expect(rendu.querySelector('section')?.getAttribute('aria-labelledby')).toBe(titre.id);
    expect(texte('.cs__surtitre')).toBe('Statut de votre vérification');
    expect(texte('.cs__description')).toBe(
      'Votre pièce, envoyée le 24 décembre 2026, est en cours d’examen. Vous recevrez une notification dès la décision.',
    );
  });

  it('montre le motif d’un refus tel que l’administrateur l’a écrit, sauts de ligne compris', () => {
    afficher(unDossierRefuse());
    expect(texte('h2')).toBe('Pièce refusée');
    expect(texte('.cs__motif-titre')).toBe('Motif du refus');
    const motif = rendu.querySelector<HTMLElement>('.cs__motif-texte')!;
    expect(motif.textContent).toBe(MOTIF_REFUS);
    expect(getComputedStyle(motif).whiteSpace).toBe('pre-line');
  });

  it('n’interprète jamais le motif comme du HTML', () => {
    afficher(unDossierRefuse({ motifRefus: '<img src=x onerror="alert(1)"> Photo <b>floue</b>' }));
    expect(rendu.querySelector('.cs__motif-texte img, .cs__motif-texte b')).toBeNull();
    expect(texte('.cs__motif-texte')).toBe('<img src=x onerror="alert(1)"> Photo <b>floue</b>');
  });

  it('ne montre aucun motif hors d’un refus', () => {
    for (const dossier of [unDossierKyc(), unDossierEnAttente(), unDossierValide()]) {
      afficher(dossier);
      expect(rendu.querySelector('.cs__motif')).withContext(dossier.statut).toBeNull();
    }
  });

  it('donne à chaque statut son ton et son icône', () => {
    const cas: [DossierKyc, string, string][] = [
      [unDossierKyc(), 'cs--attention', 'gpp_maybe'],
      [unDossierEnAttente(), 'cs--attention', 'hourglass_top'],
      [unDossierValide(), 'cs--succes', 'verified_user'],
      [unDossierRefuse(), 'cs--danger', 'gpp_bad'],
    ];
    for (const [dossier, classe, icone] of cas) {
      afficher(dossier);
      expect(rendu.querySelector('section')?.classList).withContext(dossier.statut).toContain(classe);
      expect(texte('.cs__icone mat-icon')).withContext(dossier.statut).toBe(icone);
    }
  });

  it('peut recevoir le focus sur son titre (après un envoi, la page l’y ramène)', () => {
    afficher(unDossierEnAttente());
    fixture.componentInstance.focaliser();
    expect(document.activeElement).toBe(rendu.querySelector('h2'));
    expect(rendu.querySelector('h2')?.getAttribute('tabindex')).toBe('-1');
  });

  for (const sombre of [false, true]) {
    it(`garde chaque statut lisible (AA) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      for (const dossier of [unDossierKyc(), unDossierEnAttente(), unDossierValide(), unDossierRefuse()]) {
        afficher(dossier);
        for (const selecteur of ['.cs__surtitre', 'h2', '.cs__description', '.cs__motif-titre', '.cs__motif-texte', '.cs__icone']) {
          const element = rendu.querySelector<HTMLElement>(selecteur);
          if (element !== null) {
            const ratio = contrasteDe(element);
            expect(ratio).withContext(`${dossier.statut} ${selecteur} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
          }
        }
      }
    });
  }
});
