import { cohorteDeTest, retentionAoutSeptembre, retentionDeTest } from '../../testing/donnees-cohortes';
import { CLASSES_RETENTION } from './classe-retention.model';
import { vueCohortes } from './vue-cohortes.model';

describe('Vue des cohortes pour un segment (ce que la matrice montre)', () => {
  it('une ligne par cohorte, du plus ancien au plus récent mois, avec les inscrits du segment', () => {
    const vue = vueCohortes(retentionAoutSeptembre(), 'ensemble');
    expect(vue.segment).toBe('ensemble');
    expect(vue.lignes.map((l) => [l.mois, l.inscrits])).toEqual([
      [{ annee: 2026, numero: 8 }, 12],
      [{ annee: 2026, numero: 9 }, 3],
    ]);
    expect(vue.inscrits).toBe(15);
    expect(vue.plage).toEqual(retentionAoutSeptembre().plage);
  });

  it('les colonnes sont les jalons annoncés par le serveur, une cellule par jalon dans le même ordre', () => {
    const vue = vueCohortes(retentionAoutSeptembre(), 'clients');
    expect(vue.jalons.map((j) => j.jalon)).toEqual(['J30', 'J60', 'J90']);
    for (const ligne of vue.lignes) {
      expect(ligne.cellules.map((c) => c.fenetre.jalon)).toEqual(['J30', 'J60', 'J90']);
      expect(ligne.cellules.map((c) => c.retention.jalon)).toEqual(['J30', 'J60', 'J90']);
    }
  });

  it('une cellule mesurée porte la classe de son taux ; en cours ou sans inscrit : aucune classe', () => {
    const [aout, septembre] = vueCohortes(retentionAoutSeptembre(), 'clients').lignes;
    // Août : 4, 2, 1 actifs sur 10 → 40 %, 20 %, 10 %.
    expect(aout.cellules.map((c) => c.classe)).toEqual([CLASSES_RETENTION[2], CLASSES_RETENTION[1], CLASSES_RETENTION[0]]);
    // Septembre : 1, 1 actifs sur 3 → 33,3 % deux fois, puis J90 en cours.
    expect(septembre.cellules.map((c) => c.retention.statut)).toEqual(['MESUREE', 'MESUREE', 'EN_COURS']);
    expect(septembre.cellules.map((c) => c.classe?.niveau ?? null)).toEqual([2, 2, null]);
  });

  it('suit le segment choisi : prestataires (septembre sans inscrit)', () => {
    const vue = vueCohortes(retentionAoutSeptembre(), 'prestataires');
    expect(vue.inscrits).toBe(2);
    expect(vue.lignes.map((l) => l.inscrits)).toEqual([2, 0]);
    expect(vue.lignes[1].cellules.map((c) => c.retention.statut)).toEqual(['SANS_INSCRIT', 'SANS_INSCRIT', 'EN_COURS']);
    expect(vue.lignes[1].cellules.every((c) => c.classe === null)).toBeTrue();
    // 2 actifs sur 2 → 100 % (dernière classe) ; 0 sur 2 → 0 % (première classe, mesuré : pas « sans inscrit »).
    expect(vue.lignes[0].cellules.map((c) => c.classe?.niveau)).toEqual([5, 3, 1]);
    expect(vue.lignes.map((l) => l.cellules.map((c) => c.inscrits))).withContext('chaque cellule porte la base de son taux').toEqual([[2, 2, 2], [0, 0, 0]]);
  });

  it('une plage sans aucun inscrit : des lignes quand même (l’axe des mois est continu), zéro inscrit', () => {
    const vue = vueCohortes(retentionDeTest(), 'ensemble');
    expect(vue.lignes.length).toBe(2);
    expect(vue.inscrits).toBe(0);
  });

  it('refuse une cohorte dont les mesures ne suivent pas les jalons annoncés (défaut du décodage)', () => {
    const calculeLe = new Date(2026, 11, 25, 10, 0, 0);
    const cohorte = cohorteDeTest({ annee: 2026, numero: 8 }, calculeLe, { inscrits: 1, actifs: [1, 0, 0] });
    const desordre = { ...cohorte, clients: { ...cohorte.clients, retention: [...cohorte.clients.retention].reverse() } };
    const retention = retentionDeTest({
      calculeLe,
      plage: { depuis: { annee: 2026, numero: 8 }, jusqua: { annee: 2026, numero: 8 } },
      cohortes: [desordre],
    });
    expect(() => vueCohortes(retention, 'clients')).toThrowError(/jalon/);
    expect(() => vueCohortes(retention, 'ensemble')).not.toThrow();
  });
});
