import {
  CohorteMensuelle,
  FenetreJalon,
  RetentionCohortes,
  RetentionJalon,
  SegmentInscrits,
} from '../domain/models/cohortes.model';
import { Mois, decalerMois } from '../domain/models/mois.model';

/**
 * Données de test des cohortes : des cohortes complètes, dont le test ne précise que ce qu'il vérifie. Les dates sont des
 * heures locales (le serveur envoie des `LocalDateTime` sans fuseau). Mêmes règles que le serveur (ADR 0006) : un jalon
 * est observable le 1er du mois suivant + N jours ; avant, il est EN_COURS.
 */

export const FENETRES_JALONS: readonly FenetreJalon[] = [
  { jalon: 'J30', debutJours: 0, finJours: 30 },
  { jalon: 'J60', debutJours: 30, finJours: 60 },
  { jalon: 'J90', debutJours: 60, finJours: 90 },
];

/** Instant d'observation d'un jalon pour une cohorte : le 1er du mois suivant à minuit + N jours. */
export function observableLe(mois: Mois, finJours: number): Date {
  const suivant = decalerMois(mois, 1);
  return new Date(suivant.annee, suivant.numero - 1, 1 + finJours, 0, 0, 0);
}

/**
 * Segment d'une cohorte vu à l'instant `calculeLe` : `actifs` donne les actifs de chaque jalon (dans l'ordre J30, J60,
 * J90) ; un jalon pas encore observable est EN_COURS, un segment vide SANS_INSCRIT, comme le calcule le serveur.
 */
export function segmentDeTest(mois: Mois, calculeLe: Date, inscrits: number, actifs: readonly number[] = [0, 0, 0]): SegmentInscrits {
  return {
    inscrits,
    retention: FENETRES_JALONS.map((fenetre, i): RetentionJalon => {
      const observable = observableLe(mois, fenetre.finJours);
      if (calculeLe < observable) {
        return { jalon: fenetre.jalon, statut: 'EN_COURS', observableLe: observable };
      }
      if (inscrits === 0) {
        return { jalon: fenetre.jalon, statut: 'SANS_INSCRIT', observableLe: observable };
      }
      const nombre = actifs[i] ?? 0;
      return { jalon: fenetre.jalon, statut: 'MESUREE', observableLe: observable, actifs: nombre, taux: taux(nombre, inscrits) };
    }),
  };
}

/** Une cohorte à partir des effectifs de ses clients et de ses prestataires (l'ensemble en est la somme). */
export function cohorteDeTest(
  mois: Mois,
  calculeLe: Date,
  clients: { readonly inscrits: number; readonly actifs?: readonly number[] } = { inscrits: 0 },
  prestataires: { readonly inscrits: number; readonly actifs?: readonly number[] } = { inscrits: 0 },
): CohorteMensuelle {
  const actifsClients = clients.actifs ?? [0, 0, 0];
  const actifsPrestataires = prestataires.actifs ?? [0, 0, 0];
  return {
    mois,
    ensemble: segmentDeTest(mois, calculeLe, clients.inscrits + prestataires.inscrits,
      FENETRES_JALONS.map((_, i) => (actifsClients[i] ?? 0) + (actifsPrestataires[i] ?? 0))),
    clients: segmentDeTest(mois, calculeLe, clients.inscrits, actifsClients),
    prestataires: segmentDeTest(mois, calculeLe, prestataires.inscrits, actifsPrestataires),
  };
}

/** Rétention de cohortes vides de `depuis` à `jusqua`, vues à `calculeLe` ; le test remplace les cohortes qu'il vérifie. */
export function retentionDeTest(partiel: Partial<RetentionCohortes> = {}): RetentionCohortes {
  const calculeLe = partiel.calculeLe ?? new Date(2026, 11, 25, 10, 0, 0);
  const plage = partiel.plage ?? { depuis: { annee: 2026, numero: 8 }, jusqua: { annee: 2026, numero: 9 } };
  const cohortes: CohorteMensuelle[] = [];
  for (let mois = plage.depuis; mois.annee * 12 + mois.numero <= plage.jusqua.annee * 12 + plage.jusqua.numero; mois = decalerMois(mois, 1)) {
    cohortes.push(cohorteDeTest(mois, calculeLe));
  }
  return {
    plage,
    calculeLe,
    valableJusqua: new Date(calculeLe.getTime() + 3_600_000),
    regles: { fenetreActiviteJours: 30, jalons: FENETRES_JALONS },
    cohortes,
    ...partiel,
  };
}

/**
 * Le jeu de l'exemple du serveur (AdminAnalyticsControllerTest, ADR 0006), vu le 25/12/2026 à 10:00 :
 * - août 2026 : 10 clients (4, 2, 1 actifs) et 2 prestataires (2, 1, 0) → ensemble 12 (6, 3, 1) ; tous les jalons mesurés ;
 * - septembre 2026 : 3 clients (1, 1, —) et aucun prestataire ; J90 EN_COURS jusqu'au 30/12/2026.
 */
export function retentionAoutSeptembre(): RetentionCohortes {
  const calculeLe = new Date(2026, 11, 25, 10, 0, 0);
  return retentionDeTest({
    calculeLe,
    cohortes: [
      cohorteDeTest({ annee: 2026, numero: 8 }, calculeLe, { inscrits: 10, actifs: [4, 2, 1] }, { inscrits: 2, actifs: [2, 1, 0] }),
      cohorteDeTest({ annee: 2026, numero: 9 }, calculeLe, { inscrits: 3, actifs: [1, 1, 1] }),
    ],
  });
}

/** Taux du serveur : 100 × actifs / inscrits, au dixième, la moitié vers le haut. */
function taux(actifs: number, inscrits: number): number {
  return Math.round((actifs * 1000) / inscrits) / 10;
}
