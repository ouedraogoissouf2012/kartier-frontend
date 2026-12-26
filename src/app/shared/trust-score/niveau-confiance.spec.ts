import {
  NiveauConfiance,
  REPERES_NIVEAUX,
  SCORE_MAX_MOYEN,
  SCORE_MIN_MOYEN,
  niveauConfiance,
  presentationNiveau,
} from './niveau-confiance';

describe('Niveau de confiance — lecture du Trust Score', () => {
  it('reprend les seuils du mobile (#10 mobile, PR #48) : faible sous 40, moyen de 40 à 70, élevé au-delà', () => {
    expect(SCORE_MIN_MOYEN).toBe(40);
    expect(SCORE_MAX_MOYEN).toBe(70);
  });

  it('classe les scores aux bornes de chaque niveau', () => {
    const attendus: ReadonlyArray<readonly [number, NiveauConfiance]> = [
      [0, 'faible'],
      [39, 'faible'],
      [40, 'moyen'],
      [70, 'moyen'],
      [71, 'eleve'],
      [100, 'eleve'],
    ];
    for (const [score, niveau] of attendus) {
      expect(niveauConfiance(score)).withContext(`score ${score}`).toBe(niveau);
    }
  });

  it('ne fait jamais redescendre le niveau quand le score monte, sur les 101 scores possibles', () => {
    const rang: Readonly<Record<NiveauConfiance, number>> = { faible: 0, moyen: 1, eleve: 2 };
    const niveaux = Array.from({ length: 101 }, (_, score) => niveauConfiance(score));
    expect(niveaux.every((n) => n !== null)).toBeTrue();
    for (let score = 1; score <= 100; score++) {
      expect(rang[niveaux[score]!]).withContext(`score ${score}`).toBeGreaterThanOrEqual(rang[niveaux[score - 1]!]);
    }
    expect(niveaux.filter((n) => n === 'faible').length).toBe(40);
    expect(niveaux.filter((n) => n === 'moyen').length).toBe(31);
    expect(niveaux.filter((n) => n === 'eleve').length).toBe(30);
  });

  it("ne donne aucun niveau à un score impossible (hors de [0, 100] ou non fini) : il n'est pas lu", () => {
    for (const score of [-1, -0.5, 100.5, 101, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(niveauConfiance(score)).withContext(`score ${score}`).toBeNull();
    }
  });
});

describe('Niveau de confiance — présentation', () => {
  it('nomme chaque niveau comme le mobile, avec une, deux ou trois barres pleines et une couleur de statut', () => {
    expect(presentationNiveau(12)).toEqual({ niveau: 'faible', libelle: 'Confiance faible', barres: 1, ton: 'danger' });
    expect(presentationNiveau(55)).toEqual({ niveau: 'moyen', libelle: 'Confiance moyenne', barres: 2, ton: 'attention' });
    expect(presentationNiveau(85)).toEqual({ niveau: 'eleve', libelle: 'Confiance élevée', barres: 3, ton: 'succes' });
  });

  it('distingue les trois niveaux sans la couleur : libellés et nombres de barres tous différents', () => {
    const presentations = [10, 50, 90].map((score) => presentationNiveau(score)!);
    expect(new Set(presentations.map((p) => p.libelle)).size).toBe(3);
    expect(new Set(presentations.map((p) => p.barres)).size).toBe(3);
  });

  it('dit « Pas encore de score » pour un nouveau prestataire : ni 0, ni niveau, ni barre, ni couleur de jugement', () => {
    expect(presentationNiveau(null)).toEqual({ niveau: null, libelle: 'Pas encore de score', barres: 0, ton: 'neutre' });
  });

  it('distingue un score calculé de 0 (confiance faible) d’un score absent', () => {
    expect(presentationNiveau(0)?.niveau).toBe('faible');
    expect(presentationNiveau(null)?.niveau).toBeNull();
  });

  it('ne présente rien pour un score impossible, plutôt qu’un niveau faux', () => {
    expect(presentationNiveau(140)).toBeNull();
    expect(presentationNiveau(-5)).toBeNull();
  });

  it('explique les seuils comme une lecture du score, à partir des constantes (jamais recopiés)', () => {
    expect(REPERES_NIVEAUX).toBe(
      'Lecture du score : confiance faible en dessous de 40, moyenne de 40 à 70, élevée au-delà de 70.',
    );
  });
});
