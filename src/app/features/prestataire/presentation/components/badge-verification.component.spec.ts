import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EN_CHARGEMENT, EtatChargement, etatErreur, etatPret } from '../../../../shared/etat/etat-chargement';
import { composer, couleurCalculee, ratioContraste } from '../../../../core/theme/testing/contraste';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { StatutKyc } from '../../../../shared/kyc/statut-kyc';
import { DossierKyc } from '../../domain/models/verification.model';
import { unDossierKyc } from '../../testing/donnees';
import { BadgeVerificationComponent } from './badge-verification.component';

@Component({
  standalone: true,
  imports: [BadgeVerificationComponent],
  // Le badge est posé sur le héros du profil, une zone « chrome » sombre dans les deux thèmes.
  template: `<div class="hote" style="background: var(--k-chrome)"><app-badge-verification [etat]="etat"></app-badge-verification></div>`,
})
class HoteComponent {
  etat: EtatChargement<DossierKyc> = EN_CHARGEMENT;
}

describe('BadgeVerificationComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;

  const afficher = (etat: EtatChargement<DossierKyc>): void => {
    fixture.componentInstance.etat = etat;
    fixture.detectChanges();
  };
  const avecStatut = (statut: StatutKyc): void => afficher(etatPret(unDossierKyc({ statut })));
  const badge = (): HTMLElement | null => rendu.querySelector('.bv');

  beforeEach(() => {
    fixture = TestBed.createComponent(HoteComponent);
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  it("n'affiche rien pendant le chargement du statut", () => {
    afficher(EN_CHARGEMENT);
    expect(badge()).toBeNull();
  });

  it('affiche le badge « Identité vérifiée » quand la pièce a été validée (APPROVED)', () => {
    avecStatut('APPROVED');
    expect(badge()?.textContent).toContain('Identité vérifiée');
    expect(badge()?.classList).toContain('bv--succes');
    expect(badge()?.querySelector('mat-icon')?.textContent?.trim()).toBe('verified');
  });

  for (const statut of ['NOT_SUBMITTED', 'PENDING', 'REJECTED'] as const) {
    it(`n'affiche jamais « Identité vérifiée » pour le statut ${statut}`, () => {
      avecStatut(statut);
      expect(badge()).not.toBeNull();
      expect(badge()?.textContent).not.toContain('Identité vérifiée');
      expect(badge()?.classList).not.toContain('bv--succes');
    });
  }

  it("signale l'examen en cours (PENDING) et la pièce refusée (REJECTED)", () => {
    avecStatut('PENDING');
    expect(badge()?.textContent).toContain('Vérification en cours');
    avecStatut('REJECTED');
    expect(badge()?.textContent).toContain("Pièce d'identité refusée");
  });

  it("dit que le statut est indisponible si sa lecture échoue, sans laisser croire à une identité non vérifiée", () => {
    afficher(etatErreur('Serveur injoignable.'));
    expect(badge()?.textContent).toContain('Vérification : statut indisponible');
    expect(badge()?.textContent).not.toContain('Identité');
  });

  for (const sombre of [false, true]) {
    it(`reste lisible (AA) sur le chrome en thème ${sombre ? 'sombre' : 'clair'}, quel que soit le statut`, () => {
      appliquerThemeDeTest(sombre);
      for (const statut of ['APPROVED', 'PENDING', 'REJECTED'] as const) {
        avecStatut(statut);
        const style = getComputedStyle(badge()!);
        const chrome = composer(couleurCalculee('var(--k-chrome)'), couleurCalculee('var(--k-canvas)'));
        const fond = composer(couleurCalculee(style.backgroundColor), chrome);
        // Un texte translucide se compose sur son fond avant la mesure, comme le fait le navigateur.
        const ratio = ratioContraste(composer(couleurCalculee(style.color), fond), fond);
        expect(ratio).withContext(`${statut} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
