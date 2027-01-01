import { ContratHeatmapInvalide, versHeatmap } from './contrat-heatmap-api';

/** Réponse de `GET /admin/analytics/heatmap?periode=7j` (exemple du contrat, PR backend #67). */
function reponse(): Record<string, unknown> {
  return {
    periode: '7j',
    debut: '2026-12-18T10:00:00.123456',
    calculeLe: '2026-12-25T10:00:00.123456',
    valableJusqua: '2026-12-25T11:00:00.123456',
    regles: { noteSatisfaisante: 4, notesMinimales: 5 },
    couverture: { demandes: 10, rattachees: 7, sansCoordonnees: 2, horsZone: 1 },
    quartiers: [
      {
        quartierId: 'b1e8c7a2-0000-4000-8000-000000000001',
        nom: 'Angré',
        ville: 'Abidjan',
        latitude: 5.395,
        longitude: -3.989,
        rayonKm: 2.0,
        demandes: 7,
        categorieDominante: 'CUISINE',
        categories: [
          { categorie: 'CUISINE', demandes: 3 },
          { categorie: 'PLOMBERIE', demandes: 3 },
          { categorie: 'MENAGE', demandes: 1 },
        ],
        satisfaction: { statut: 'CALCULE', taux: 75.0, notes: 8, notesSatisfaisantes: 6 },
      },
      {
        quartierId: 'b1e8c7a2-0000-4000-8000-000000000002',
        nom: 'Riviera',
        ville: 'Abidjan',
        latitude: 5.37,
        longitude: -3.965,
        rayonKm: 1.5,
        demandes: 0,
        categorieDominante: null,
        categories: [],
        satisfaction: { statut: 'NON_CALCULE', taux: null, notes: 2, notesSatisfaisantes: null },
      },
    ],
  };
}

type Json = Record<string, unknown>;
const quartier = (json: Json, i = 0): Json => (json['quartiers'] as Json[])[i];

/** La réponse, modifiée par `changer`, doit être refusée en nommant le champ fautif. */
function refusee(changer: (json: Json) => void, champ: RegExp): void {
  const json = reponse();
  changer(json);
  expect(() => versHeatmap(json)).toThrowMatching((e) => e instanceof ContratHeatmapInvalide && champ.test(e.message));
}

describe('Contrat de la heatmap — lecture', () => {
  it('traduit la réponse du serveur en modèle du domaine', () => {
    const heatmap = versHeatmap(reponse());
    expect(heatmap.periode).toBe('7j');
    expect(heatmap.debut).toEqual(new Date(2026, 11, 18, 10, 0, 0, 123));
    expect(heatmap.calculeLe).toEqual(new Date(2026, 11, 25, 10, 0, 0, 123));
    expect(heatmap.valableJusqua).toEqual(new Date(2026, 11, 25, 11, 0, 0, 123));
    expect(heatmap.regles).toEqual({ noteSatisfaisante: 4, notesMinimales: 5 });
    expect(heatmap.couverture).toEqual({ demandes: 10, rattachees: 7, sansCoordonnees: 2, horsZone: 1 });
    expect(heatmap.quartiers[0]).toEqual({
      id: 'b1e8c7a2-0000-4000-8000-000000000001',
      nom: 'Angré',
      ville: 'Abidjan',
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
    });
  });

  it('un taux non calculé ne garde que le nombre de notes (petits effectifs : rien d’autre n’est publié)', () => {
    expect(versHeatmap(reponse()).quartiers[1]).toEqual(
      jasmine.objectContaining({ categorieDominante: null, categories: [], satisfaction: { statut: 'NON_CALCULE', notes: 2 } }),
    );
  });

  it('garde l’ordre des quartiers reçu du serveur', () => {
    expect(versHeatmap(reponse()).quartiers.map((q) => q.nom)).toEqual(['Angré', 'Riviera']);
  });

  it('accepte une catégorie inconnue de cette version du web (ajoutée au backend avant)', () => {
    const json = reponse();
    quartier(json)['categories'] = [{ categorie: 'TOILETTAGE', demandes: 7 }];
    quartier(json)['categorieDominante'] = 'TOILETTAGE';
    expect(versHeatmap(json).quartiers[0].categories).toEqual([{ categorie: 'TOILETTAGE', demandes: 7 }]);
  });

  it('accepte un référentiel sans quartier', () => {
    const json = reponse();
    json['quartiers'] = [];
    expect(versHeatmap(json).quartiers).toEqual([]);
  });

  it('ignore les champs ajoutés par une version plus récente du serveur', () => {
    const json = reponse();
    json['nouveauChamp'] = { a: 1 };
    quartier(json)['population'] = 12000;
    expect(() => versHeatmap(json)).not.toThrow();
  });

  it('lit des dates sans fraction de seconde, ou avec jusqu’à 9 décimales', () => {
    const json = reponse();
    json['debut'] = '2026-12-18T10:00';
    json['calculeLe'] = '2026-12-25T10:00:00.123456789';
    const heatmap = versHeatmap(json);
    expect(heatmap.debut).toEqual(new Date(2026, 11, 18, 10, 0));
    expect(heatmap.calculeLe).toEqual(new Date(2026, 11, 25, 10, 0, 0, 123));
  });
});

describe('Contrat de la heatmap — refus d’une réponse hors contrat', () => {
  it('refuse ce qui n’est pas un objet', () => {
    for (const corps of [null, undefined, 'texte', 42, []]) {
      expect(() => versHeatmap(corps)).withContext(String(corps)).toThrowError(ContratHeatmapInvalide);
    }
  });

  it('nomme le vrai problème : une liste à la place d’un objet', () => {
    refusee((j) => (j['regles'] = [4, 5]), /« regles » devrait être un objet/);
    refusee((j) => (quartier(j)['satisfaction'] = []), /« quartiers\[0\]\.satisfaction » devrait être un objet/);
  });

  it('refuse une période hors de l’ensemble fermé', () => {
    refusee((j) => (j['periode'] = '7J'), /periode/);
    refusee((j) => delete j['periode'], /periode/);
  });

  it('refuse une date illisible ou impossible', () => {
    refusee((j) => (j['debut'] = 'hier'), /debut/);
    refusee((j) => (j['calculeLe'] = '2026-02-31T10:00:00'), /calculeLe/);
    refusee((j) => (j['valableJusqua'] = null), /valableJusqua/);
  });

  it('refuse des règles ou une couverture qui ne sont pas des entiers positifs', () => {
    refusee((j) => ((j['regles'] as Json)['notesMinimales'] = '5'), /regles\.notesMinimales/);
    refusee((j) => ((j['couverture'] as Json)['horsZone'] = -1), /couverture\.horsZone/);
    refusee((j) => ((j['couverture'] as Json)['demandes'] = 1.5), /couverture\.demandes/);
    refusee((j) => delete j['couverture'], /couverture/);
  });

  it('refuse une liste de quartiers absente', () => {
    refusee((j) => (j['quartiers'] = null), /quartiers/);
  });

  it('refuse un quartier sans identifiant ou sans nom', () => {
    refusee((j) => (quartier(j)['quartierId'] = ''), /quartiers\[0\]\.quartierId/);
    refusee((j) => (quartier(j)['nom'] = '   '), /quartiers\[0\]\.nom/);
    refusee((j) => (quartier(j, 1)['ville'] = 12), /quartiers\[1\]\.ville/);
  });

  it('refuse une position hors du globe ou un rayon nul', () => {
    refusee((j) => (quartier(j)['latitude'] = 91), /quartiers\[0\]\.latitude/);
    refusee((j) => (quartier(j)['latitude'] = -90.5), /quartiers\[0\]\.latitude/);
    refusee((j) => (quartier(j)['longitude'] = 180.1), /quartiers\[0\]\.longitude/);
    refusee((j) => (quartier(j)['longitude'] = Number.NaN), /quartiers\[0\]\.longitude/);
    refusee((j) => (quartier(j)['rayonKm'] = 0), /quartiers\[0\]\.rayonKm/);
    refusee((j) => (quartier(j)['rayonKm'] = Number.POSITIVE_INFINITY), /quartiers\[0\]\.rayonKm/);
  });

  it('accepte les bornes exactes du globe', () => {
    const json = reponse();
    quartier(json)['latitude'] = -90;
    quartier(json)['longitude'] = 180;
    quartier(json, 1)['latitude'] = 90;
    quartier(json, 1)['longitude'] = -180;
    expect(() => versHeatmap(json)).not.toThrow();
  });

  it('refuse un nombre de demandes négatif ou décimal, y compris dans la répartition', () => {
    refusee((j) => (quartier(j)['demandes'] = -1), /quartiers\[0\]\.demandes/);
    refusee((j) => ((quartier(j)['categories'] as Json[])[1]['demandes'] = 2.5), /quartiers\[0\]\.categories\[1\]\.demandes/);
    refusee((j) => ((quartier(j)['categories'] as Json[])[0]['demandes'] = 0), /quartiers\[0\]\.categories\[0\]\.demandes/);
    refusee((j) => ((quartier(j)['categories'] as Json[])[2]['categorie'] = ''), /quartiers\[0\]\.categories\[2\]\.categorie/);
    refusee((j) => (quartier(j)['categories'] = 'CUISINE'), /quartiers\[0\]\.categories/);
  });

  it('refuse une catégorie dominante qui n’est ni un code ni null', () => {
    refusee((j) => (quartier(j)['categorieDominante'] = 3), /quartiers\[0\]\.categorieDominante/);
    refusee((j) => (quartier(j)['categorieDominante'] = ''), /quartiers\[0\]\.categorieDominante/);
  });

  it('refuse un taux calculé sans valeur, hors de 0–100, ou plus de notes favorables que de notes', () => {
    const satisfaction = (j: Json): Json => quartier(j)['satisfaction'] as Json;
    refusee((j) => (satisfaction(j)['taux'] = null), /quartiers\[0\]\.satisfaction\.taux/);
    refusee((j) => (satisfaction(j)['taux'] = 100.1), /quartiers\[0\]\.satisfaction\.taux/);
    refusee((j) => (satisfaction(j)['taux'] = -0.1), /quartiers\[0\]\.satisfaction\.taux/);
    refusee((j) => (satisfaction(j)['notesSatisfaisantes'] = 9), /quartiers\[0\]\.satisfaction\.notesSatisfaisantes/);
    refusee((j) => (satisfaction(j)['notesSatisfaisantes'] = null), /quartiers\[0\]\.satisfaction\.notesSatisfaisantes/);
    refusee((j) => (satisfaction(j)['notes'] = -1), /quartiers\[0\]\.satisfaction\.notes/);
  });

  it('accepte les taux extrêmes 0 % et 100 %', () => {
    const json = reponse();
    (quartier(json)['satisfaction'] as Json)['taux'] = 0;
    (quartier(json)['satisfaction'] as Json)['notesSatisfaisantes'] = 0;
    expect(() => versHeatmap(json)).not.toThrow();
    (quartier(json)['satisfaction'] as Json)['taux'] = 100;
    (quartier(json)['satisfaction'] as Json)['notesSatisfaisantes'] = 8;
    expect(() => versHeatmap(json)).not.toThrow();
  });

  it('refuse un taux NON calculé qui publierait quand même un taux ou des notes favorables (petits effectifs)', () => {
    const satisfaction = (j: Json): Json => quartier(j, 1)['satisfaction'] as Json;
    refusee((j) => (satisfaction(j)['taux'] = 50), /quartiers\[1\]\.satisfaction\.taux/);
    refusee((j) => (satisfaction(j)['notesSatisfaisantes'] = 1), /quartiers\[1\]\.satisfaction\.notesSatisfaisantes/);
  });

  it('refuse un statut de satisfaction inconnu', () => {
    refusee((j) => ((quartier(j)['satisfaction'] as Json)['statut'] = 'PARTIEL'), /quartiers\[0\]\.satisfaction\.statut/);
    refusee((j) => (quartier(j)['satisfaction'] = null), /quartiers\[0\]\.satisfaction/);
  });
});
