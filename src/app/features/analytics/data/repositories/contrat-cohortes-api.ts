import { instantServeur } from '../../../../shared/format/date-serveur';
import {
  CohorteMensuelle,
  FenetreJalon,
  ReglesRetention,
  RetentionCohortes,
  RetentionJalon,
  SegmentInscrits,
} from '../../domain/models/cohortes.model';
import { Mois, comparerMois, ecrireMois, lireMois, memeMois } from '../../domain/models/mois.model';
import { PlageCohortes, moisDeLaPlage } from '../../domain/models/plage-cohortes.model';

/**
 * Contrat JSON de `GET /admin/analytics/cohorts?depuis=…&jusqua=…` (`CohortesResponse`, backend main, PR #80, ADR 0006)
 * et sa traduction en modèle du domaine.
 *
 * Décodage STRICT : la matrice tire couleurs, textes et statuts de ces nombres ; une réponse hors contrat est refusée en
 * entier plutôt qu'affichée à moitié. Sont vérifiés, en plus des types : une cohorte par mois de la plage dans l'ordre, une
 * mesure par jalon des règles dans leur ordre, `ensemble` = `clients` + `prestataires`, des actifs et un taux SEULEMENT pour
 * une mesure (jamais un 0 % inventé pour un jalon en cours), un taux qui correspond aux effectifs (au dixième), et un
 * statut cohérent avec l'instant du calcul (EN_COURS ⇔ pas encore observable). Le message nomme le champ fautif
 * (diagnostic), il n'est jamais montré à l'utilisateur. Les champs inconnus sont ignorés.
 */

export class ContratCohortesInvalide extends Error {
  constructor(champ: string, attendu: string) {
    super(`Réponse des cohortes hors contrat : « ${champ} » devrait être ${attendu}.`);
    this.name = 'ContratCohortesInvalide';
  }
}

type Objet = Readonly<Record<string, unknown>>;

/** Écart toléré entre le taux reçu et 100 × actifs / inscrits : l'arrondi au dixième du serveur (plus une marge flottante). */
const ECART_ARRONDI = 0.05 + 1e-9;

export function versRetentionCohortes(json: unknown): RetentionCohortes {
  const racine = objet(json, 'réponse');
  const plage = lirePlage(racine);
  const calculeLe = date(racine['calculeLe'], 'calculeLe');
  const valableJusqua = date(racine['valableJusqua'], 'valableJusqua');
  if (valableJusqua <= calculeLe) {
    throw new ContratCohortesInvalide('valableJusqua', 'postérieur à calculeLe');
  }
  const regles = lireRegles(racine['regles'], 'regles');
  const contexte: Contexte = { calculeLe, jalons: regles.jalons };
  const attendus = moisDeLaPlage(plage);
  const cohortes = liste(racine['cohortes'], 'cohortes');
  if (cohortes.length !== attendus.length) {
    throw new ContratCohortesInvalide('cohortes', `une liste d'une cohorte par mois de la plage (${attendus.length})`);
  }
  return {
    plage,
    calculeLe,
    valableJusqua,
    regles,
    cohortes: cohortes.map((c, i) => cohorte(c, `cohortes[${i}]`, attendus[i], contexte)),
  };
}

interface Contexte {
  readonly calculeLe: Date;
  readonly jalons: readonly FenetreJalon[];
}

function lirePlage(racine: Objet): PlageCohortes {
  const depuis = mois(racine['depuis'], 'depuis');
  const jusqua = mois(racine['jusqua'], 'jusqua');
  if (comparerMois(depuis, jusqua) > 0) {
    throw new ContratCohortesInvalide('depuis', 'au plus jusqua');
  }
  return { depuis, jusqua };
}

function lireRegles(valeur: unknown, chemin: string): ReglesRetention {
  const o = objet(valeur, chemin);
  const fenetre = entier(o['fenetreActiviteJours'], `${chemin}.fenetreActiviteJours`);
  if (fenetre < 1) {
    throw new ContratCohortesInvalide(`${chemin}.fenetreActiviteJours`, 'au moins 1 jour');
  }
  const jalons = liste(o['jalons'], `${chemin}.jalons`);
  if (jalons.length === 0) {
    throw new ContratCohortesInvalide(`${chemin}.jalons`, 'une liste non vide');
  }
  const lus: FenetreJalon[] = [];
  jalons.forEach((j, i) => {
    const c = `${chemin}.jalons[${i}]`;
    const fenetreJalon = lireFenetre(j, c);
    if (lus.some((l) => l.jalon === fenetreJalon.jalon)) {
      throw new ContratCohortesInvalide(`${c}.jalon`, 'un code de jalon unique');
    }
    if (lus.length > 0 && fenetreJalon.finJours <= lus[lus.length - 1].finJours) {
      throw new ContratCohortesInvalide(`${c}.finJours`, 'après la fin du jalon précédent');
    }
    lus.push(fenetreJalon);
  });
  return { fenetreActiviteJours: fenetre, jalons: lus };
}

function lireFenetre(valeur: unknown, chemin: string): FenetreJalon {
  const o = objet(valeur, chemin);
  const jalon = texteNonVide(o['jalon'], `${chemin}.jalon`);
  const debutJours = entier(o['debutJours'], `${chemin}.debutJours`);
  const finJours = entier(o['finJours'], `${chemin}.finJours`);
  if (finJours <= debutJours) {
    throw new ContratCohortesInvalide(`${chemin}.finJours`, 'après debutJours');
  }
  return { jalon, debutJours, finJours };
}

function cohorte(valeur: unknown, chemin: string, attendu: Mois, contexte: Contexte): CohorteMensuelle {
  const o = objet(valeur, chemin);
  const moisCohorte = mois(o['mois'], `${chemin}.mois`);
  if (!memeMois(moisCohorte, attendu)) {
    throw new ContratCohortesInvalide(`${chemin}.mois`, `le mois ${ecrireMois(attendu)} (ordre de la plage)`);
  }
  // Effectifs d'abord : la somme se vérifie avant que les taux de l'ensemble ne soient jugés sur des inscrits faux.
  const ensemble = objet(o['ensemble'], `${chemin}.ensemble`);
  const clients = objet(o['clients'], `${chemin}.clients`);
  const prestataires = objet(o['prestataires'], `${chemin}.prestataires`);
  const inscritsEnsemble = entier(ensemble['inscrits'], `${chemin}.ensemble.inscrits`);
  const inscritsClients = entier(clients['inscrits'], `${chemin}.clients.inscrits`);
  const inscritsPrestataires = entier(prestataires['inscrits'], `${chemin}.prestataires.inscrits`);
  if (inscritsEnsemble !== inscritsClients + inscritsPrestataires) {
    throw new ContratCohortesInvalide(`${chemin}.ensemble.inscrits`, 'la somme des clients et des prestataires');
  }
  return {
    mois: moisCohorte,
    ensemble: segment(ensemble, inscritsEnsemble, `${chemin}.ensemble`, contexte),
    clients: segment(clients, inscritsClients, `${chemin}.clients`, contexte),
    prestataires: segment(prestataires, inscritsPrestataires, `${chemin}.prestataires`, contexte),
  };
}

function segment(o: Objet, inscrits: number, chemin: string, contexte: Contexte): SegmentInscrits {
  const mesures = liste(o['retention'], `${chemin}.retention`);
  if (mesures.length !== contexte.jalons.length) {
    throw new ContratCohortesInvalide(`${chemin}.retention`, `une mesure par jalon des règles (${contexte.jalons.length})`);
  }
  return {
    inscrits,
    retention: mesures.map((m, i) => mesure(m, `${chemin}.retention[${i}]`, contexte.jalons[i], inscrits, contexte.calculeLe)),
  };
}

function mesure(valeur: unknown, chemin: string, fenetre: FenetreJalon, inscrits: number, calculeLe: Date): RetentionJalon {
  const o = objet(valeur, chemin);
  if (o['jalon'] !== fenetre.jalon) {
    throw new ContratCohortesInvalide(`${chemin}.jalon`, `${fenetre.jalon} (ordre des règles)`);
  }
  const observableLe = date(o['observableLe'], `${chemin}.observableLe`);
  const observable = calculeLe >= observableLe;
  const statut = o['statut'];
  switch (statut) {
    case 'MESUREE': {
      if (!observable) {
        throw new ContratCohortesInvalide(`${chemin}.statut`, 'EN_COURS avant la date d’observation');
      }
      if (inscrits === 0) {
        throw new ContratCohortesInvalide(`${chemin}.statut`, 'SANS_INSCRIT pour un segment vide');
      }
      const actifs = entier(o['actifs'], `${chemin}.actifs`);
      if (actifs > inscrits) {
        throw new ContratCohortesInvalide(`${chemin}.actifs`, `au plus les inscrits (${inscrits})`);
      }
      const taux = nombreEntre(o['taux'], 0, 100, `${chemin}.taux`);
      if (Math.abs(taux - (100 * actifs) / inscrits) > ECART_ARRONDI) {
        throw new ContratCohortesInvalide(`${chemin}.taux`, `100 × actifs / inscrits au dixième (${actifs} sur ${inscrits})`);
      }
      return { jalon: fenetre.jalon, statut, observableLe, actifs, taux };
    }
    case 'EN_COURS':
    case 'SANS_INSCRIT': {
      if (statut === 'EN_COURS' && observable) {
        throw new ContratCohortesInvalide(`${chemin}.statut`, 'mesuré après la date d’observation');
      }
      if (statut === 'SANS_INSCRIT' && (!observable || inscrits > 0)) {
        throw new ContratCohortesInvalide(`${chemin}.statut`, 'SANS_INSCRIT seulement pour un segment vide et observable');
      }
      absent(o['actifs'], `${chemin}.actifs`);
      absent(o['taux'], `${chemin}.taux`);
      return { jalon: fenetre.jalon, statut, observableLe };
    }
    default:
      throw new ContratCohortesInvalide(`${chemin}.statut`, 'MESUREE, EN_COURS ou SANS_INSCRIT');
  }
}

function objet(valeur: unknown, chemin: string): Objet {
  if (typeof valeur !== 'object' || valeur === null || Array.isArray(valeur)) {
    throw new ContratCohortesInvalide(chemin, 'un objet');
  }
  return valeur as Objet;
}

function liste(valeur: unknown, chemin: string): readonly unknown[] {
  if (!Array.isArray(valeur)) {
    throw new ContratCohortesInvalide(chemin, 'une liste');
  }
  return valeur;
}

function mois(valeur: unknown, chemin: string): Mois {
  const lu = typeof valeur === 'string' ? lireMois(valeur) : null;
  if (lu === null) {
    throw new ContratCohortesInvalide(chemin, 'un mois AAAA-MM');
  }
  return lu;
}

function date(valeur: unknown, chemin: string): Date {
  const instant = typeof valeur === 'string' ? instantServeur(valeur) : null;
  if (instant === null) {
    throw new ContratCohortesInvalide(chemin, 'une date-heure ISO 8601 du serveur');
  }
  return instant;
}

function texteNonVide(valeur: unknown, chemin: string): string {
  if (typeof valeur !== 'string' || valeur.trim() === '') {
    throw new ContratCohortesInvalide(chemin, 'un texte non vide');
  }
  return valeur;
}

function entier(valeur: unknown, chemin: string): number {
  if (typeof valeur !== 'number' || !Number.isSafeInteger(valeur) || valeur < 0) {
    throw new ContratCohortesInvalide(chemin, 'un entier positif ou nul');
  }
  return valeur;
}

function nombreEntre(valeur: unknown, min: number, max: number, chemin: string): number {
  if (typeof valeur !== 'number' || !Number.isFinite(valeur) || valeur < min || valeur > max) {
    throw new ContratCohortesInvalide(chemin, `un nombre de ${min} à ${max}`);
  }
  return valeur;
}

/** Un champ que le serveur ne publie pas pour ce statut : `null` ou absent ; toute valeur serait une mesure inventée. */
function absent(valeur: unknown, chemin: string): void {
  if (valeur !== null && valeur !== undefined) {
    throw new ContratCohortesInvalide(chemin, 'absent pour un jalon sans mesure');
  }
}
