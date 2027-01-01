import { Heatmap, QuartierHeatmap } from '../domain/models/heatmap.model';

/**
 * Données de test de la heatmap : un quartier ou une heatmap complets, dont le test ne précise que ce qu'il vérifie.
 * Les dates sont des heures locales (le serveur envoie des `LocalDateTime` sans fuseau).
 */

let suivant = 0;

export function quartierDeTest(partiel: Partial<QuartierHeatmap> = {}): QuartierHeatmap {
  suivant += 1;
  return {
    id: `quartier-${suivant}`,
    nom: `Quartier ${suivant}`,
    ville: 'Abidjan',
    centre: { latitude: 5.36, longitude: -3.99 },
    rayonKm: 1.5,
    demandes: 0,
    categorieDominante: null,
    categories: [],
    satisfaction: { statut: 'NON_CALCULE', notes: 0 },
    ...partiel,
  };
}

export function heatmapDeTest(partiel: Partial<Heatmap> = {}): Heatmap {
  const quartiers = partiel.quartiers ?? [];
  const rattachees = quartiers.reduce((total, q) => total + q.demandes, 0);
  return {
    periode: '30j',
    debut: new Date(2026, 10, 26, 10, 0, 0),
    calculeLe: new Date(2026, 11, 26, 10, 0, 0),
    valableJusqua: new Date(2026, 11, 26, 11, 0, 0),
    regles: { noteSatisfaisante: 4, notesMinimales: 5 },
    couverture: { demandes: rattachees, rattachees, sansCoordonnees: 0, horsZone: 0 },
    quartiers,
    ...partiel,
  };
}

/** Trois quartiers d'Abidjan aux activités contrastées : le cas « carte remplie » des tests de pages. */
export function heatmapAbidjan(partiel: Partial<Heatmap> = {}): Heatmap {
  return heatmapDeTest({
    quartiers: [
      quartierDeTest({
        id: 'angre',
        nom: 'Angré',
        centre: { latitude: 5.395, longitude: -3.989 },
        rayonKm: 2,
        demandes: 7,
        categorieDominante: 'CUISINE',
        categories: [
          { categorie: 'CUISINE', demandes: 3 },
          { categorie: 'PLOMBERIE', demandes: 3 },
          { categorie: 'MENAGE', demandes: 1 },
        ],
        satisfaction: { statut: 'CALCULE', taux: 75, notes: 8, notesSatisfaisantes: 6 },
      }),
      quartierDeTest({
        id: 'cocody',
        nom: 'Cocody',
        centre: { latitude: 5.36, longitude: -3.98 },
        rayonKm: 1.8,
        demandes: 2,
        categorieDominante: 'PLOMBERIE',
        categories: [{ categorie: 'PLOMBERIE', demandes: 2 }],
        satisfaction: { statut: 'NON_CALCULE', notes: 2 },
      }),
      quartierDeTest({
        id: 'riviera',
        nom: 'Riviera',
        centre: { latitude: 5.37, longitude: -3.965 },
        rayonKm: 1.5,
        demandes: 0,
        satisfaction: { statut: 'NON_CALCULE', notes: 0 },
      }),
    ],
    couverture: { demandes: 12, rattachees: 9, sansCoordonnees: 2, horsZone: 1 },
    ...partiel,
  });
}
