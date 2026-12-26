import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { EN_CHARGEMENT, EtatChargement, etatErreur, etatPret } from '../../../../shared/etat/etat-chargement';
import { DossierKyc } from '../../domain/models/dossier-kyc.model';
import { unDossierKyc } from '../../testing/donnees';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { BadgeKycComponent } from './badge-kyc.component';

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

@Component({
  standalone: true,
  imports: [BadgeKycComponent],
  template: `<div class="carte"><app-badge-kyc [etat]="etat"></app-badge-kyc></div>`,
  styles: [`.carte { background: var(--k-card); padding: 8px; }`],
})
class HoteComponent {
  etat: EtatChargement<DossierKyc> = EN_CHARGEMENT;
}

describe('BadgeKycComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;

  const afficher = (etat: EtatChargement<DossierKyc>): void => {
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

  it('annonce le chargement sans prétendre à un statut', () => {
    expect(rendu.querySelector('.bk')).toBeNull();
    expect(lisible(rendu.querySelector('.bk__attente')?.textContent)).toBe('Pièce d’identité : chargement…');
  });

  it('dit « Indisponible » si les dossiers n’ont pas pu être lus, plutôt que « non soumise »', () => {
    afficher(etatErreur('Serveur injoignable'));
    expect(lisible(rendu.querySelector('.bk')?.textContent)).toBe('help_outline Indisponible');
    expect(rendu.querySelector('.bk')?.classList).toContain('bk--neutre');
  });

  it('montre une pièce à examiner avec sa date de soumission', () => {
    afficher(etatPret(unDossierKyc({ statut: 'PENDING', soumisLe: '2026-12-20T10:30:00' })));
    expect(lisible(rendu.querySelector('.bk')?.textContent)).toBe('hourglass_top À examiner');
    expect(rendu.querySelector('.bk')?.classList).toContain('bk--attente');
    expect(lisible(rendu.querySelector('.bk__detail')?.textContent)).toBe('soumise le 20/12/2026');
    expect(rendu.querySelector('.bk__detail time')?.getAttribute('datetime')).toBe('2026-12-20T10:30:00');
  });

  it('montre une pièce validée avec la date de la décision', () => {
    afficher(etatPret(unDossierKyc({ statut: 'APPROVED', decideLe: '2026-12-21T08:00:00', motifRefus: 'ancien motif' })));
    expect(lisible(rendu.querySelector('.bk')?.textContent)).toBe('verified_user Validée');
    expect(lisible(rendu.querySelector('.bk__detail')?.textContent)).toBe('le 21/12/2026');
    expect(rendu.querySelector('.bk__motif')).toBeNull();
  });

  it('montre une pièce refusée avec la date et le motif transmis au prestataire', () => {
    afficher(etatPret(unDossierKyc({ statut: 'REJECTED', decideLe: '2026-12-21T08:00:00', motifRefus: 'Photo floue' })));
    expect(lisible(rendu.querySelector('.bk')?.textContent)).toBe('gpp_bad Refusée');
    expect(lisible(rendu.querySelector('.bk__detail')?.textContent)).toBe('le 21/12/2026');
    expect(lisible(rendu.querySelector('.bk__motif')?.textContent)).toBe('Motif : Photo floue');
  });

  it('n’invente aucune date absente', () => {
    afficher(etatPret(unDossierKyc({ statut: 'NOT_SUBMITTED', soumisLe: null, decideLe: null })));
    expect(lisible(rendu.querySelector('.bk')?.textContent)).toBe('remove_moderator Non soumise');
    expect(rendu.querySelector('.bk__detail')).toBeNull();
    afficher(etatPret(unDossierKyc({ statut: 'PENDING', soumisLe: null })));
    expect(rendu.querySelector('.bk__detail')).toBeNull();
  });

  for (const sombre of [false, true]) {
    it(`garde chaque statut lisible (AA) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      for (const statut of ['PENDING', 'APPROVED', 'REJECTED', 'NOT_SUBMITTED']) {
        afficher(etatPret(unDossierKyc({ statut, decideLe: '2026-12-21T08:00:00', motifRefus: 'Photo floue' })));
        for (const selecteur of ['.bk', '.bk__detail', '.bk__motif']) {
          const element = rendu.querySelector<HTMLElement>(selecteur);
          if (element !== null) {
            const ratio = contrasteDe(element);
            expect(ratio).withContext(`${statut} ${selecteur} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
          }
        }
      }
    });
  }

  it('donne à chaque statut sa couleur : attente ambre, validée verte, refusée rouge, non soumise neutre', () => {
    const couleurDe = (statut: string): string => {
      afficher(etatPret(unDossierKyc({ statut })));
      return getComputedStyle(rendu.querySelector('.bk')!).color;
    };
    expect(couleurDe('PENDING')).toBe('rgb(146, 64, 14)');
    expect(couleurDe('APPROVED')).toBe('rgb(4, 120, 87)');
    expect(couleurDe('REJECTED')).toBe('rgb(185, 28, 28)');
    expect(couleurDe('NOT_SUBMITTED')).toBe('rgb(71, 85, 105)');
  });
});
