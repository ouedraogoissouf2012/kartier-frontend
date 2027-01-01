import { PERIODES_HEATMAP, PERIODE_PAR_DEFAUT, demandesDe, estPeriodeHeatmap } from './heatmap.model';
import { quartierDeTest } from '../../testing/donnees';

describe('Heatmap — périodes', () => {
  it('reprend l’ensemble fermé du serveur, écrit exactement ainsi (ADR 0004 du backend)', () => {
    expect(PERIODES_HEATMAP).toEqual(['7j', '30j', '90j']);
  });

  it('reconnaît une période acceptée et refuse toute autre écriture', () => {
    expect(estPeriodeHeatmap('7j')).toBeTrue();
    expect(estPeriodeHeatmap('30j')).toBeTrue();
    expect(estPeriodeHeatmap('90j')).toBeTrue();
    for (const refusee of ['7J', '7', '', ' 7j', '7j ', '365j', 'toString']) {
      expect(estPeriodeHeatmap(refusee)).withContext(refusee).toBeFalse();
    }
  });

  it('ouvre la carte sur les 30 derniers jours', () => {
    expect(PERIODE_PAR_DEFAUT).toBe('30j');
  });
});

describe('Heatmap — demandes d’un quartier', () => {
  const quartier = quartierDeTest({
    demandes: 7,
    categories: [
      { categorie: 'CUISINE', demandes: 3 },
      { categorie: 'PLOMBERIE', demandes: 3 },
      { categorie: 'MENAGE', demandes: 1 },
    ],
  });

  it('toutes catégories : le total du quartier', () => {
    expect(demandesDe(quartier, null)).toBe(7);
  });

  it('une catégorie : sa part de la répartition', () => {
    expect(demandesDe(quartier, 'PLOMBERIE')).toBe(3);
    expect(demandesDe(quartier, 'MENAGE')).toBe(1);
  });

  it('une catégorie absente de la répartition : zéro demande', () => {
    expect(demandesDe(quartier, 'JARDINAGE')).toBe(0);
  });
});
