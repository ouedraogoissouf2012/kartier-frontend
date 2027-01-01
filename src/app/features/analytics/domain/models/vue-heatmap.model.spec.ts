import { choixCategories, vueHeatmap } from './vue-heatmap.model';
import { CODES_CATEGORIE_SERVICE } from '../../../../shared/categories/categorie-service';
import { heatmapAbidjan, heatmapDeTest, quartierDeTest } from '../../testing/donnees';

describe('Vue de la heatmap — toutes catégories', () => {
  const vue = vueHeatmap(heatmapAbidjan(), null);

  it('range les quartiers du plus demandé au moins demandé', () => {
    expect(vue.lignes.map((l) => [l.quartier.nom, l.demandes])).toEqual([
      ['Angré', 7],
      ['Cocody', 2],
      ['Riviera', 0],
    ]);
  });

  it('calcule l’échelle sur le maximum affiché et classe chaque quartier', () => {
    expect(vue.echelle.classes[vue.echelle.classes.length - 1].max).toBe(7);
    expect(vue.lignes.map((l) => l.classe.teinte)).toEqual([4, 1, 0]);
  });

  it('compte les demandes sur la carte et les quartiers qui en ont', () => {
    expect(vue.demandesSurCarte).toBe(9);
    expect(vue.quartiersAvecDemandes).toBe(2);
  });
});

describe('Vue de la heatmap — une catégorie', () => {
  it('ne compte que les demandes de la catégorie, et re-range les quartiers selon elles', () => {
    const vue = vueHeatmap(heatmapAbidjan(), 'PLOMBERIE');
    expect(vue.lignes.map((l) => [l.quartier.nom, l.demandes])).toEqual([
      ['Angré', 3],
      ['Cocody', 2],
      ['Riviera', 0],
    ]);
    expect(vue.demandesSurCarte).toBe(5);
    expect(vue.quartiersAvecDemandes).toBe(2);
    expect(vue.echelle.classes[vue.echelle.classes.length - 1].max).toBe(3);
  });

  it('une catégorie absente de la période : tous les quartiers à zéro, la seule classe « zéro »', () => {
    const vue = vueHeatmap(heatmapAbidjan(), 'JARDINAGE');
    expect(vue.lignes.every((l) => l.demandes === 0 && l.classe.teinte === 0)).toBeTrue();
    expect(vue.demandesSurCarte).toBe(0);
    expect(vue.quartiersAvecDemandes).toBe(0);
    expect(vue.echelle.classes.length).toBe(1);
  });

  it('re-range selon la catégorie : un quartier moins demandé au total peut passer devant', () => {
    const heatmap = heatmapDeTest({
      quartiers: [
        quartierDeTest({ nom: 'A', demandes: 9, categories: [{ categorie: 'MENAGE', demandes: 8 }, { categorie: 'CUISINE', demandes: 1 }] }),
        quartierDeTest({ nom: 'B', demandes: 4, categories: [{ categorie: 'CUISINE', demandes: 4 }] }),
      ],
    });
    expect(vueHeatmap(heatmap, null).lignes.map((l) => l.quartier.nom)).toEqual(['A', 'B']);
    expect(vueHeatmap(heatmap, 'CUISINE').lignes.map((l) => l.quartier.nom)).toEqual(['B', 'A']);
  });
});

describe('Vue de la heatmap — ordre à égalité', () => {
  it('à égalité de demandes : ordre alphabétique français du nom (accents compris), puis identifiant', () => {
    const heatmap = heatmapDeTest({
      quartiers: [
        quartierDeTest({ id: 'z', nom: 'Yopougon', demandes: 3 }),
        quartierDeTest({ id: 'b', nom: 'Éden', demandes: 3 }),
        quartierDeTest({ id: 'c', nom: 'Adjamé', demandes: 3 }),
        quartierDeTest({ id: 'a', nom: 'Éden', demandes: 3 }),
        quartierDeTest({ id: 'd', nom: 'Zone 4', demandes: 5 }),
      ],
    });
    expect(vueHeatmap(heatmap, null).lignes.map((l) => l.quartier.id)).toEqual(['d', 'c', 'a', 'b', 'z']);
  });

  it('ne modifie pas l’ordre reçu du serveur (la heatmap reste immuable)', () => {
    const heatmap = heatmapAbidjan();
    const avant = heatmap.quartiers.map((q) => q.id);
    vueHeatmap(heatmap, 'PLOMBERIE');
    expect(heatmap.quartiers.map((q) => q.id)).toEqual(avant);
  });
});

describe('Vue de la heatmap — référentiel vide', () => {
  it('aucun quartier : aucune ligne, la seule classe « zéro »', () => {
    const vue = vueHeatmap(heatmapDeTest({ quartiers: [] }), null);
    expect(vue.lignes).toEqual([]);
    expect(vue.echelle.classes.length).toBe(1);
    expect(vue.demandesSurCarte).toBe(0);
  });
});

describe('Choix de catégories du filtre', () => {
  it('propose les douze catégories du backend, dans son ordre, chacune avec ses demandes sur la carte', () => {
    const choix = choixCategories(heatmapAbidjan());
    expect(choix.map((c) => c.code)).toEqual([...CODES_CATEGORIE_SERVICE]);
    const demandes = Object.fromEntries(choix.map((c) => [c.code, c.demandes]));
    expect(demandes['PLOMBERIE']).toBe(5);
    expect(demandes['CUISINE']).toBe(3);
    expect(demandes['MENAGE']).toBe(1);
    expect(demandes['JARDINAGE']).toBe(0);
  });

  it('ajoute à la fin une catégorie inconnue de cette version du web (ajoutée au backend avant), triée par code', () => {
    const heatmap = heatmapDeTest({
      quartiers: [
        quartierDeTest({ demandes: 3, categories: [{ categorie: 'TOILETTAGE', demandes: 2 }, { categorie: 'COIFFURE', demandes: 1 }] }),
        quartierDeTest({ demandes: 1, categories: [{ categorie: 'TOILETTAGE', demandes: 1 }] }),
      ],
    });
    const choix = choixCategories(heatmap);
    expect(choix.slice(-2)).toEqual([
      { code: 'COIFFURE', demandes: 1 },
      { code: 'TOILETTAGE', demandes: 3 },
    ]);
    expect(choix.length).toBe(CODES_CATEGORIE_SERVICE.length + 2);
  });
});
