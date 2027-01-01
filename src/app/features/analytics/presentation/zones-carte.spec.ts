import { vueHeatmap } from '../domain/models/vue-heatmap.model';
import { heatmapAbidjan } from '../testing/donnees';
import { zonesCarte } from './zones-carte';

describe('Zones de la carte', () => {
  const heatmap = heatmapAbidjan();

  it('une zone par quartier : centre, rayon, demandes du filtre, teinte, nom accessible et détails', () => {
    const zones = zonesCarte(vueHeatmap(heatmap, null), null, heatmap.regles);
    expect(zones.length).toBe(3);
    const angre = zones.find((z) => z.id === 'angre')!;
    expect(angre.centre).toEqual({ latitude: 5.395, longitude: -3.989 });
    expect(angre.rayonKm).toBe(2);
    expect(angre.demandes).toBe(7);
    expect(angre.teinte).toBe(4);
    expect(angre.nom).toBe('Angré : 7 demandes');
    expect(angre.details[0]).toBe('Angré, Abidjan');
  });

  it('suit le filtre de catégorie', () => {
    const zones = zonesCarte(vueHeatmap(heatmap, 'PLOMBERIE'), 'PLOMBERIE', heatmap.regles);
    const cocody = zones.find((z) => z.id === 'cocody')!;
    expect(cocody.demandes).toBe(2);
    expect(cocody.nom).toBe('Cocody : 2 demandes (Plomberie)');
  });

  it('dessine les zones les plus demandées en dernier (au-dessus des autres là où elles se chevauchent)', () => {
    const zones = zonesCarte(vueHeatmap(heatmap, null), null, heatmap.regles);
    expect(zones.map((z) => z.id)).toEqual(['riviera', 'cocody', 'angre']);
  });

  it('chaque zone prend la teinte de sa classe de densité', () => {
    const zones = zonesCarte(vueHeatmap(heatmap, null), null, heatmap.regles);
    expect(zones.map((z) => [z.id, z.teinte])).toEqual([['riviera', 0], ['cocody', 1], ['angre', 4]]);
  });
});
