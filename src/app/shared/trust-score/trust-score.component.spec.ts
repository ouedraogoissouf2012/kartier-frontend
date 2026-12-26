import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { EN_CHARGEMENT, EtatChargement, etatErreur, etatPret } from '../etat/etat-chargement';
import { REPERES_NIVEAUX } from './niveau-confiance';
import { unTrustScore, unTrustScoreNonCalcule, uneMetrique } from './testing/donnees';
import { CIRCONFERENCE_JAUGE, PerspectiveTrustScore, TrustScoreComponent } from './trust-score.component';
import { TrustScore } from './trust-score.model';

@Component({
  standalone: true,
  imports: [TrustScoreComponent],
  template: `<app-trust-score [etat]="etat" [perspective]="perspective" (reessayer)="reessais = reessais + 1"></app-trust-score>`,
})
class HoteComponent {
  etat: EtatChargement<TrustScore> = EN_CHARGEMENT;
  perspective: PerspectiveTrustScore = 'prestataire';
  reessais = 0;
}

describe('TrustScoreComponent — vu par le prestataire (son profil)', () => {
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

  it("s'adresse au prestataire, sans lecture en niveaux : son profil reste tel qu'avant", () => {
    afficher(etatPret(unTrustScore({ score: 85 })));
    expect(texte('.ts__sous-titre')).toBe('Indice de confiance calculé par Kartier à partir de votre activité');
    expect(rendu.querySelector('app-niveau-confiance')).toBeNull();
    expect(rendu.querySelector('.ts__reperes')).toBeNull();
    expect(rendu.querySelector('.ts__explication')?.classList).not.toContain('ts__explication--lecture');

    afficher(etatPret(unTrustScoreNonCalcule()));
    expect(texte('.ts__explication')).toBe(
      'Pas encore de Trust Score : il se calcule dès que vos premières prestations sont évaluées ou clôturées.',
    );
    expect(rendu.querySelector('app-niveau-confiance')).toBeNull();
  });
});

describe('TrustScoreComponent — vu par un client (profil public du prestataire)', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let rendu: HTMLElement;

  const afficher = (etat: EtatChargement<TrustScore>): void => {
    fixture.componentInstance.etat = etat;
    fixture.detectChanges();
  };
  const texte = (selecteur: string): string => rendu.querySelector(selecteur)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const niveau = (): string => texte('app-niveau-confiance .nc__libelle');

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HoteComponent, NoopAnimationsModule] });
    fixture = TestBed.createComponent(HoteComponent);
    fixture.componentInstance.perspective = 'client';
    rendu = fixture.nativeElement;
  });

  it("parle du prestataire à la troisième personne, jamais de « votre » activité", () => {
    afficher(etatPret(unTrustScoreNonCalcule()));
    expect(texte('.ts__sous-titre')).toBe("Indice de confiance calculé par Kartier à partir de l'activité du prestataire");
    expect(rendu.textContent).not.toMatch(/\bvos?\b|votre/i);
  });

  it('lit le score en niveau de confiance, à côté de la jauge', () => {
    afficher(etatPret(unTrustScore({ score: 85 })));
    expect(niveau()).toBe('Confiance élevée');
    afficher(etatPret(unTrustScore({ score: 55 })));
    expect(niveau()).toBe('Confiance moyenne');
    afficher(etatPret(unTrustScore({ score: 12 })));
    expect(niveau()).toBe('Confiance faible');
    expect(texte('.ts__score')).withContext('la jauge garde le score du serveur').toBe('12');
    expect(rendu.querySelector('.ts__synthese app-niveau-confiance')).not.toBeNull();
  });

  it('présente les seuils comme une lecture du score, sous l’explication', () => {
    afficher(etatPret(unTrustScore({ score: 85, couverture: 70 })));
    expect(texte('.ts__reperes')).toBe(REPERES_NIVEAUX);
    expect(texte('.ts__explication')).toContain('Calculé sur 70 % des critères');
    expect(rendu.querySelector('.ts__explication')?.classList).toContain('ts__explication--lecture');
  });

  it('dit « Pas encore de score » pour un nouveau prestataire, sans seuils ni niveau inventé', () => {
    afficher(etatPret(unTrustScoreNonCalcule()));
    expect(niveau()).toBe('Pas encore de score');
    expect(texte('.ts__score')).toBe('—');
    expect(rendu.querySelector('.ts__arc')).toBeNull();
    expect(texte('.ts__explication p')).toBe(
      "Pas encore de score : ce prestataire n'a pas encore assez d'activité sur Kartier. Son Trust Score se calcule "
        + 'dès que ses premières prestations sont évaluées ou clôturées.',
    );
    expect(rendu.querySelector('.ts__reperes')).withContext('pas de seuils sans score').toBeNull();
  });

  it("ne montre ni niveau ni seuils pendant le calcul, ni en cas d'échec", () => {
    afficher(EN_CHARGEMENT);
    expect(rendu.querySelector('app-niveau-confiance')).toBeNull();
    expect(rendu.querySelector('.ts__reperes')).toBeNull();
    afficher(etatErreur('Prestataire introuvable'));
    expect(rendu.querySelector('app-niveau-confiance')).toBeNull();
    expect(rendu.querySelector('.ts__reperes')).toBeNull();
    expect(texte('[role="alert"]')).toContain('Prestataire introuvable');
  });

  it('détaille toujours les cinq critères, comme pour le prestataire', () => {
    afficher(etatPret(unTrustScore()));
    expect(rendu.querySelectorAll('.ts__metrique').length).toBe(5);
    expect(texte('.ts__metrique:nth-child(4) .ts__m-libelle')).toContain('Compte vérifié par Kartier');
  });
});
