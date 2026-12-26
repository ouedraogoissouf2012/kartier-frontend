import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { EN_CHARGEMENT, EtatChargement, etatErreur, etatPret } from '../../../../shared/etat/etat-chargement';
import { ResumeTrustScore } from '../../domain/models/trust-score.model';
import { unTrustScore } from '../../testing/donnees';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { BadgeTrustScoreComponent } from './badge-trust-score.component';

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

@Component({
  standalone: true,
  imports: [BadgeTrustScoreComponent],
  template: `
    <div class="carte">
      <app-badge-trust-score [etat]="etat" nom="Awa Koné" (reessayer)="relances = relances + 1"></app-badge-trust-score>
    </div>
  `,
  styles: [`.carte { background: var(--k-card); padding: 8px; }`],
})
class HoteComponent {
  etat: EtatChargement<ResumeTrustScore> = EN_CHARGEMENT;
  relances = 0;
}

describe('BadgeTrustScoreComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;

  const afficher = (etat: EtatChargement<ResumeTrustScore>): void => {
    fixture.componentInstance.etat = etat;
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HoteComponent] });
    fixture = TestBed.createComponent(HoteComponent);
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => appliquerThemeDeTest(false));

  it('annonce le calcul en cours', () => {
    expect(rendu.querySelector('mat-spinner')).not.toBeNull();
    expect(lisible(rendu.querySelector('.bt__attente')?.textContent)).toBe('Calcul…');
  });

  it('montre le score du serveur sur 100, nommé en entier pour les lecteurs d’écran', () => {
    afficher(etatPret(unTrustScore({ score: 78, couverture: 100 })));
    const badge = rendu.querySelector('.bt')!;
    expect(badge.classList).toContain('bt--calcule');
    expect(lisible(badge.querySelector('.bt__valeur')?.textContent)).toBe('78');
    expect(lisible(badge.querySelector('.bt__sur')?.textContent)).toBe('/100');
    expect(lisible(badge.querySelector('.bt__masque')?.textContent)).toBe('Trust Score : 78 sur 100');
    expect(badge.querySelector('.bt__valeur')?.getAttribute('aria-hidden')).toBe('true');
    expect(rendu.querySelector('.bt__detail')).toBeNull();
  });

  it('précise quand le score ne repose que sur une partie des critères', () => {
    afficher(etatPret(unTrustScore({ score: 64, couverture: 60 })));
    expect(lisible(rendu.querySelector('.bt__detail')?.textContent)).toBe('sur 60 % des critères');
  });

  it('dit qu’un score n’est pas calculé, sans afficher de nombre', () => {
    afficher(etatPret(unTrustScore({ statut: 'NON_CALCULE', score: null })));
    const badge = rendu.querySelector('.bt')!;
    expect(badge.classList).toContain('bt--neutre');
    expect(badge.querySelector('.bt__valeur')).toBeNull();
    expect(lisible(badge.textContent)).toContain('Non calculé');
    expect(lisible(rendu.querySelector('.bt__detail')?.textContent)).toBe('historique insuffisant');
  });

  it('en cas d’échec, dit « Indisponible » et permet de relancer le calcul de ce prestataire', () => {
    afficher(etatErreur('Serveur injoignable'));
    expect(lisible(rendu.querySelector('.bt')?.textContent)).toBe('Indisponible');
    const relancer = rendu.querySelector<HTMLButtonElement>('button[aria-label="Relancer le calcul du Trust Score de Awa Koné"]')!;
    relancer.click();
    expect(fixture.componentInstance.relances).toBe(1);
  });

  for (const sombre of [false, true]) {
    it(`reste lisible (AA) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      for (const etat of [
        etatPret(unTrustScore({ score: 64, couverture: 60 })),
        etatPret(unTrustScore({ statut: 'NON_CALCULE', score: null })),
        etatErreur('x'),
      ]) {
        afficher(etat);
        for (const selecteur of ['.bt', '.bt__valeur', '.bt__sur', '.bt__detail', '.bt__attente']) {
          const element = rendu.querySelector<HTMLElement>(selecteur);
          if (element !== null) {
            const ratio = contrasteDe(element);
            expect(ratio).withContext(`${etat.statut} ${selecteur} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
          }
        }
      }
    });
  }
});
