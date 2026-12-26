import { instantServeur } from '../../../../shared/format/date-serveur';
import {
  CouvertureHeatmap,
  DemandesCategorie,
  Heatmap,
  PeriodeHeatmap,
  QuartierHeatmap,
  ReglesSatisfaction,
  SatisfactionQuartier,
  estPeriodeHeatmap,
} from '../../domain/models/heatmap.model';

/**
 * Contrat JSON de `GET /admin/analytics/heatmap?periode=…` (`HeatmapResponse`, backend main, PR #67, ADR 0004) et sa
 * traduction en modèle du domaine.
 *
 * Décodage STRICT : la carte décide de couleurs et de classes à partir de ces nombres ; une réponse hors contrat
 * (champ absent, nombre négatif ou décimal, position hors du globe, taux publié sous le seuil de petits effectifs…)
 * est refusée en entier plutôt qu'affichée à moitié. Le message nomme le champ fautif (diagnostic), il n'est jamais
 * montré à l'utilisateur. Les champs inconnus (ajoutés par une version plus récente du serveur) sont ignorés.
 */

export class ContratHeatmapInvalide extends Error {
  constructor(champ: string, attendu: string) {
    super(`Réponse de la heatmap hors contrat : « ${champ} » devrait être ${attendu}.`);
    this.name = 'ContratHeatmapInvalide';
  }
}

type Objet = Readonly<Record<string, unknown>>;

export function versHeatmap(json: unknown): Heatmap {
  const racine = objet(json, 'réponse');
  return {
    periode: periode(racine['periode'], 'periode'),
    debut: date(racine['debut'], 'debut'),
    calculeLe: date(racine['calculeLe'], 'calculeLe'),
    valableJusqua: date(racine['valableJusqua'], 'valableJusqua'),
    regles: regles(racine['regles'], 'regles'),
    couverture: couverture(racine['couverture'], 'couverture'),
    quartiers: liste(racine['quartiers'], 'quartiers').map((q, i) => quartier(q, `quartiers[${i}]`)),
  };
}

function regles(valeur: unknown, chemin: string): ReglesSatisfaction {
  const o = objet(valeur, chemin);
  return {
    noteSatisfaisante: entier(o['noteSatisfaisante'], `${chemin}.noteSatisfaisante`),
    notesMinimales: entier(o['notesMinimales'], `${chemin}.notesMinimales`),
  };
}

function couverture(valeur: unknown, chemin: string): CouvertureHeatmap {
  const o = objet(valeur, chemin);
  return {
    demandes: entier(o['demandes'], `${chemin}.demandes`),
    rattachees: entier(o['rattachees'], `${chemin}.rattachees`),
    sansCoordonnees: entier(o['sansCoordonnees'], `${chemin}.sansCoordonnees`),
    horsZone: entier(o['horsZone'], `${chemin}.horsZone`),
  };
}

function quartier(valeur: unknown, chemin: string): QuartierHeatmap {
  const o = objet(valeur, chemin);
  const dominante = o['categorieDominante'];
  return {
    id: texteNonVide(o['quartierId'], `${chemin}.quartierId`),
    nom: texteNonVide(o['nom'], `${chemin}.nom`),
    ville: texte(o['ville'], `${chemin}.ville`),
    centre: {
      latitude: nombreEntre(o['latitude'], -90, 90, `${chemin}.latitude`),
      longitude: nombreEntre(o['longitude'], -180, 180, `${chemin}.longitude`),
    },
    rayonKm: nombreStrictementPositif(o['rayonKm'], `${chemin}.rayonKm`),
    demandes: entier(o['demandes'], `${chemin}.demandes`),
    categorieDominante: dominante === null ? null : texteNonVide(dominante, `${chemin}.categorieDominante`),
    categories: liste(o['categories'], `${chemin}.categories`).map((c, i) => categorie(c, `${chemin}.categories[${i}]`)),
    satisfaction: satisfaction(o['satisfaction'], `${chemin}.satisfaction`),
  };
}

function categorie(valeur: unknown, chemin: string): DemandesCategorie {
  const o = objet(valeur, chemin);
  const demandes = entier(o['demandes'], `${chemin}.demandes`);
  if (demandes === 0) {
    throw new ContratHeatmapInvalide(`${chemin}.demandes`, 'au moins 1 (une catégorie listée a des demandes)');
  }
  return { categorie: texteNonVide(o['categorie'], `${chemin}.categorie`), demandes };
}

function satisfaction(valeur: unknown, chemin: string): SatisfactionQuartier {
  const o = objet(valeur, chemin);
  const notes = entier(o['notes'], `${chemin}.notes`);
  switch (o['statut']) {
    case 'CALCULE': {
      const notesSatisfaisantes = entier(o['notesSatisfaisantes'], `${chemin}.notesSatisfaisantes`);
      if (notesSatisfaisantes > notes) {
        throw new ContratHeatmapInvalide(`${chemin}.notesSatisfaisantes`, `au plus le nombre de notes (${notes})`);
      }
      return { statut: 'CALCULE', taux: nombreEntre(o['taux'], 0, 100, `${chemin}.taux`), notes, notesSatisfaisantes };
    }
    case 'NON_CALCULE':
      // Sous le seuil de petits effectifs, le serveur ne publie ni taux ni notes favorables : les recevoir serait une fuite.
      if (o['taux'] !== null && o['taux'] !== undefined) {
        throw new ContratHeatmapInvalide(`${chemin}.taux`, 'absent pour un taux non calculé');
      }
      if (o['notesSatisfaisantes'] !== null && o['notesSatisfaisantes'] !== undefined) {
        throw new ContratHeatmapInvalide(`${chemin}.notesSatisfaisantes`, 'absent pour un taux non calculé');
      }
      return { statut: 'NON_CALCULE', notes };
    default:
      throw new ContratHeatmapInvalide(`${chemin}.statut`, 'CALCULE ou NON_CALCULE');
  }
}

function objet(valeur: unknown, chemin: string): Objet {
  if (typeof valeur !== 'object' || valeur === null || Array.isArray(valeur)) {
    throw new ContratHeatmapInvalide(chemin, 'un objet');
  }
  return valeur as Objet;
}

function liste(valeur: unknown, chemin: string): readonly unknown[] {
  if (!Array.isArray(valeur)) {
    throw new ContratHeatmapInvalide(chemin, 'une liste');
  }
  return valeur;
}

function periode(valeur: unknown, chemin: string): PeriodeHeatmap {
  if (typeof valeur !== 'string' || !estPeriodeHeatmap(valeur)) {
    throw new ContratHeatmapInvalide(chemin, '7j, 30j ou 90j');
  }
  return valeur;
}

function date(valeur: unknown, chemin: string): Date {
  const instant = typeof valeur === 'string' ? instantServeur(valeur) : null;
  if (instant === null) {
    throw new ContratHeatmapInvalide(chemin, 'une date-heure ISO 8601 du serveur');
  }
  return instant;
}

function texte(valeur: unknown, chemin: string): string {
  if (typeof valeur !== 'string') {
    throw new ContratHeatmapInvalide(chemin, 'un texte');
  }
  return valeur;
}

function texteNonVide(valeur: unknown, chemin: string): string {
  if (typeof valeur !== 'string' || valeur.trim() === '') {
    throw new ContratHeatmapInvalide(chemin, 'un texte non vide');
  }
  return valeur;
}

function entier(valeur: unknown, chemin: string): number {
  if (typeof valeur !== 'number' || !Number.isSafeInteger(valeur) || valeur < 0) {
    throw new ContratHeatmapInvalide(chemin, 'un entier positif ou nul');
  }
  return valeur;
}

function nombreEntre(valeur: unknown, min: number, max: number, chemin: string): number {
  if (typeof valeur !== 'number' || !Number.isFinite(valeur) || valeur < min || valeur > max) {
    throw new ContratHeatmapInvalide(chemin, `un nombre de ${min} à ${max}`);
  }
  return valeur;
}

function nombreStrictementPositif(valeur: unknown, chemin: string): number {
  if (typeof valeur !== 'number' || !Number.isFinite(valeur) || valeur <= 0) {
    throw new ContratHeatmapInvalide(chemin, 'un nombre strictement positif');
  }
  return valeur;
}
