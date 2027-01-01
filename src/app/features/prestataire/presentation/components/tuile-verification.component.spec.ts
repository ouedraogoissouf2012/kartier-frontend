import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { EN_CHARGEMENT, EtatChargement, etatErreur, etatPret } from '../../../../shared/etat/etat-chargement';
import { DossierKyc } from '../../domain/models/verification.model';
import { unDossierEnAttente, unDossierKyc, unDossierRefuse, unDossierValide } from '../../testing/donnees';
import { TuileVerificationComponent } from './tuile-verification.component';

describe('TuileVerificationComponent', () => {
  let fixture: ComponentFixture<TuileVerificationComponent>;
  let rendu: HTMLElement;

  const afficher = (etat: EtatChargement<DossierKyc>): void => {
    fixture.componentRef.setInput('etat', etat);
    fixture.detectChanges();
  };
  const texte = (selecteur: string): string => rendu.querySelector(selecteur)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const lien = (): HTMLAnchorElement => rendu.querySelector<HTMLAnchorElement>('a.tv__lien')!;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(TuileVerificationComponent);
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  it('est une section titrée « Vérification d’identité »', () => {
    afficher(etatPret(unDossierKyc()));
    const titre = rendu.querySelector('h2')!;
    expect(titre.textContent?.trim()).toBe('Vérification d’identité');
    expect(rendu.querySelector('section')?.getAttribute('aria-labelledby')).toBe(titre.id);
  });

  it('résume le statut et propose l’action qui convient, vers la page de vérification', () => {
    const cas: [EtatChargement<DossierKyc>, string, string][] = [
      [etatPret(unDossierKyc()), 'À faire : envoyez votre pièce d’identité', 'Faire vérifier mon identité'],
      [etatPret(unDossierEnAttente()), 'En cours d’examen', 'Voir ma vérification'],
      [etatPret(unDossierValide()), 'Identité vérifiée', 'Voir ma vérification'],
      [etatPret(unDossierRefuse()), 'Pièce refusée : envoyez-en une autre', 'Envoyer une nouvelle pièce'],
      [EN_CHARGEMENT, 'Chargement du statut…', 'Voir ma vérification'],
      [etatErreur('Statut de vérification indisponible.'), 'Statut indisponible pour l’instant', 'Voir ma vérification'],
    ];
    for (const [etat, resume, action] of cas) {
      afficher(etat);
      expect(texte('.tv__resume')).withContext(etat.statut).toBe(resume);
      expect(texte('a.tv__lien .tv__lien-texte')).withContext(etat.statut).toBe(action);
      expect(lien().getAttribute('href')).withContext(etat.statut).toBe('/prestataire/profil/verification-identite');
    }
  });

  it('colore l’icône selon le statut, neutre tant qu’il est inconnu', () => {
    const icone = (etat: EtatChargement<DossierKyc>): string => {
      afficher(etat);
      return Array.from(rendu.querySelector('.tv__icone')!.classList).find((c) => c.startsWith('tv__icone--')) ?? '';
    };
    expect(icone(etatPret(unDossierKyc()))).toBe('tv__icone--attention');
    expect(icone(etatPret(unDossierValide()))).toBe('tv__icone--succes');
    expect(icone(etatPret(unDossierRefuse()))).toBe('tv__icone--danger');
    expect(icone(EN_CHARGEMENT)).toBe('tv__icone--neutre');
    expect(icone(etatErreur('x'))).toBe('tv__icone--neutre');
  });

  for (const sombre of [false, true]) {
    it(`reste lisible (AA) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      for (const etat of [etatPret(unDossierKyc()), etatPret(unDossierValide()), etatPret(unDossierRefuse()), EN_CHARGEMENT]) {
        afficher(etat);
        for (const selecteur of ['h2', '.tv__resume', '.tv__lien-texte', '.tv__icone']) {
          const ratio = contrasteDe(rendu.querySelector<HTMLElement>(selecteur)!);
          expect(ratio).withContext(`${etat.statut} ${selecteur} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
        }
      }
    });
  }
});
