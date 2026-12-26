import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { EN_CHARGEMENT, EtatChargement, etatErreur, etatPret } from '../../../../shared/etat/etat-chargement';
import { TrustScore } from '../../domain/models/trust-score.model';
import { unTrustScore, uneMetrique } from '../../testing/donnees';
import { CIRCONFERENCE_JAUGE, TrustScoreComponent } from './trust-score.component';

@Component({
  standalone: true,
  imports: [TrustScoreComponent],
  template: `<app-trust-score [etat]="etat" (reessayer)="reessais = reessais + 1"></app-trust-score>`,
})
class HoteComponent {
  etat: EtatChargement<TrustScore> = EN_CHARGEMENT;
  reessais = 0;
}

describe('TrustScoreComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;

  const afficher = (etat: EtatChargement<TrustScore>): void => {
    fixture.componentInstance.etat = etat;
    fixture.detectChanges();
  };
  const texte = (selecteur: string): string => rendu.querySelector(selecteur)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const longueurArc = (): number => Number(rendu.querySelector('.ts__arc')!.getAttribute('stroke-dasharray')!.split(' ')[0]);

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HoteComponent, NoopAnimationsModule] });
    fixture = TestBed.createComponent(HoteComponent);
    rendu = fixture.nativeElement;
  });

  it('est une carte de statistique du design system', () => {
    afficher(etatPret(unTrustScore()));
    expect(rendu.querySelector('section.k-stat-card')).not.toBeNull();
  });

  it('annonce le chargement du score', () => {
    afficher(EN_CHARGEMENT);
    expect(rendu.querySelector('[role="status"]')?.textContent).toContain('Calcul du Trust Score');
    expect(rendu.querySelector('.ts__jauge')).toBeNull();
  });

  it("affiche l'échec avec son message et propose de réessayer", () => {
    afficher(etatErreur('Serveur injoignable.'));
    expect(texte('[role="alert"]')).toContain('Serveur injoignable.');
    (rendu.querySelector('.ts__reessayer') as HTMLButtonElement).click();
    expect(fixture.componentInstance.reessais).toBe(1);
  });

  it('affiche le score sur 100 et remplit la jauge en proportion', () => {
    afficher(etatPret(unTrustScore({ score: 78 })));
    expect(texte('.ts__score')).toBe('78');
    expect(rendu.querySelector('.ts__jauge')?.getAttribute('aria-label')).toBe('Trust Score : 78 sur 100');
    expect(longueurArc()).toBeCloseTo(0.78 * CIRCONFERENCE_JAUGE, 3);
  });

  it("ne dessine aucun arc pour un score calculé de 0, mais affiche ce 0", () => {
    afficher(etatPret(unTrustScore({ score: 0 })));
    expect(texte('.ts__score')).toBe('0');
    expect(rendu.querySelector('.ts__arc')).toBeNull();
  });

  it("dit sur quelle part des critères le score repose quand elle n'est pas complète", () => {
    afficher(etatPret(unTrustScore({ couverture: 85 })));
    expect(texte('.ts__explication')).toContain('Calculé sur 85 % des critères');
    afficher(etatPret(unTrustScore({ couverture: 100 })));
    expect(texte('.ts__explication')).not.toContain('Calculé sur');
  });

  it("n'invente pas de score quand il n'est pas encore calculé (NON_CALCULE) : jauge vide et explication", () => {
    afficher(etatPret(unTrustScore({ statut: 'NON_CALCULE', score: null, couverture: 15 })));
    expect(texte('.ts__score')).toBe('—');
    expect(rendu.querySelector('.ts__arc')).withContext("aucun arc, pas même le point d'une extrémité arrondie").toBeNull();
    expect(rendu.querySelector('.ts__piste')).not.toBeNull();
    expect(rendu.querySelector('.ts__jauge')?.getAttribute('aria-label')).toBe('Trust Score pas encore calculé');
    expect(texte('.ts__explication')).toContain('Pas encore de Trust Score');
    expect(texte('.ts__explication')).not.toContain('Calculé sur');
  });

  it('détaille les cinq métriques avec leur poids, et dit pourquoi une métrique manque', () => {
    afficher(etatPret(unTrustScore()));
    const lignes = Array.from(rendu.querySelectorAll('.ts__metrique')).map((l) => l.textContent!.replace(/\s+/g, ' ').trim());
    expect(lignes.length).toBe(5);
    expect(lignes[0]).toContain('Note des clients');
    expect(lignes[0]).toContain('30 %');
    expect(lignes[0]).toContain('92 / 100');
    expect(lignes[2]).toContain('Rapidité de réponse');
    expect(lignes[2]).toContain('Pas encore mesuré');
  });

  it("dessine la barre d'une métrique retenue à sa valeur, et aucune barre pour une métrique absente", () => {
    afficher(etatPret(unTrustScore({
      metriques: [
        uneMetrique({ code: 'NOTE', valeur: 92 }),
        uneMetrique({ code: 'COMPLETION', statut: 'INSUFFISANT', valeur: null, observations: 2 }),
      ],
    })));
    const [note, completion] = Array.from(rendu.querySelectorAll<HTMLElement>('.ts__metrique'));
    expect(note.querySelector<HTMLElement>('.ts__m-remplissage')?.style.width).toBe('92%');
    expect(completion.querySelector('.ts__m-barre')).toBeNull();
    expect(completion.classList).toContain('ts__metrique--absente');
  });
});
