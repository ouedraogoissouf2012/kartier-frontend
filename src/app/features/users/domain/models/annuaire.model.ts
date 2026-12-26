import { EtatChargement, etatPret } from '../../../../shared/etat/etat-chargement';
import { instantServeur } from '../../../../shared/format/date-serveur';
import { texteComparable } from '../../../../shared/format/texte-comparable';
import { Compte, estPrestataire } from './compte.model';
import { DossierKyc, dossierNonSoumis } from './dossier-kyc.model';

/**
 * Annuaire des comptes de l'administration : vues, recherche, tri et pagination. Le serveur renvoie tous les comptes
 * d'un coup (pas de pagination côté API, backend #32) : tout se fait ici, sur la liste reçue.
 */

/** Vues de l'annuaire, dans l'ordre d'affichage. */
export const VUES_ANNUAIRE = ['TOUS', 'A_EXAMINER', 'PRESTATAIRES', 'CLIENTS', 'ADMINISTRATEURS', 'DESACTIVES'] as const;
export type VueAnnuaire = (typeof VUES_ANNUAIRE)[number];

const LIBELLES_VUE: Readonly<Record<VueAnnuaire, string>> = {
  TOUS: 'Tous',
  A_EXAMINER: 'Pièces à examiner',
  PRESTATAIRES: 'Prestataires',
  CLIENTS: 'Clients',
  ADMINISTRATEURS: 'Administrateurs',
  DESACTIVES: 'Désactivés',
};

export function libelleVue(vue: VueAnnuaire): string {
  return LIBELLES_VUE[vue];
}

/** Dossiers KYC indexés par prestataire ; `null` tant qu'ils ne sont pas connus (chargement ou échec). */
export type DossiersParPrestataire = ReadonlyMap<string, DossierKyc>;

export function indexerDossiers(dossiers: readonly DossierKyc[]): DossiersParPrestataire {
  return new Map(dossiers.map((d) => [d.prestataireId, d]));
}

function pieceEnAttente(compte: Compte, dossiers: DossiersParPrestataire | null): boolean {
  return estPrestataire(compte) && dossiers?.get(compte.id)?.statut === 'PENDING';
}

export function dansVue(compte: Compte, vue: VueAnnuaire, dossiers: DossiersParPrestataire | null): boolean {
  switch (vue) {
    case 'TOUS':
      return true;
    case 'A_EXAMINER':
      return pieceEnAttente(compte, dossiers);
    case 'PRESTATAIRES':
      return compte.role === 'PRESTATAIRE';
    case 'CLIENTS':
      return compte.role === 'CLIENT';
    case 'ADMINISTRATEURS':
      return compte.role === 'ADMIN';
    case 'DESACTIVES':
      return !compte.actif;
  }
}

/** Nombre de comptes par vue ; celui des pièces à examiner est `null` tant que les dossiers sont inconnus. */
export type CompteParVue = Readonly<Record<VueAnnuaire, number | null>>;

export function compterParVue(comptes: readonly Compte[], dossiers: DossiersParPrestataire | null): CompteParVue {
  const compter = (vue: VueAnnuaire): number => comptes.filter((c) => dansVue(c, vue, dossiers)).length;
  return {
    TOUS: comptes.length,
    A_EXAMINER: dossiers === null ? null : compter('A_EXAMINER'),
    PRESTATAIRES: compter('PRESTATAIRES'),
    CLIENTS: compter('CLIENTS'),
    ADMINISTRATEURS: compter('ADMINISTRATEURS'),
    DESACTIVES: compter('DESACTIVES'),
  };
}

const CHIFFRES_DE_TELEPHONE = /^[\d+().-]+$/;

function chiffres(texte: string): string {
  return texte.replace(/\D/g, '');
}

/**
 * Recherche dans le nom, le courriel et le téléphone, sans tenir compte de la casse ni des accents : chaque mot doit
 * apparaître. Un mot fait de chiffres (et de `+ ( ) . -`) se cherche aussi dans les seuls chiffres du téléphone :
 * « 0700000001 » trouve « +225 07 00 00 00 01 ».
 */
export function correspondRecherche(compte: Compte, recherche: string): boolean {
  const mots = texteComparable(recherche).split(/\s+/).filter((mot) => mot !== '');
  const texte = texteComparable([compte.nom, compte.email, compte.telephone ?? ''].join(' '));
  const telephone = chiffres(compte.telephone ?? '');
  return mots.every((mot) => {
    if (texte.includes(mot)) {
      return true;
    }
    const chiffresDuMot = chiffres(mot);
    return CHIFFRES_DE_TELEPHONE.test(mot) && chiffresDuMot !== '' && telephone.includes(chiffresDuMot);
  });
}

export interface CriteresAnnuaire {
  readonly vue: VueAnnuaire;
  readonly recherche: string;
}

/** Instant d'une date du serveur pour un tri ; une date absente ou illisible se range après toutes les autres. */
function instantPourTri(date: string | null, absente: number): number {
  return (date === null ? null : instantServeur(date))?.getTime() ?? absente;
}

const PAR_NOM = (a: Compte, b: Compte): number => a.nom.localeCompare(b.nom, 'fr');

/**
 * Comptes d'une vue correspondant à la recherche. Ordre : inscriptions les plus récentes d'abord ; la file des pièces à
 * examiner suit l'ordre du serveur (la pièce soumise le plus tôt d'abord). Égalité : par nom.
 */
export function selectionner(
  comptes: readonly Compte[],
  criteres: CriteresAnnuaire,
  dossiers: DossiersParPrestataire | null,
): readonly Compte[] {
  const retenus = comptes.filter((c) => dansVue(c, criteres.vue, dossiers) && correspondRecherche(c, criteres.recherche));
  const ordre =
    criteres.vue === 'A_EXAMINER'
      ? (a: Compte, b: Compte): number =>
          instantPourTri(dossiers?.get(a.id)?.soumisLe ?? null, Infinity) -
            instantPourTri(dossiers?.get(b.id)?.soumisLe ?? null, Infinity) || PAR_NOM(a, b)
      : (a: Compte, b: Compte): number =>
          instantPourTri(b.createdAt, -Infinity) - instantPourTri(a.createdAt, -Infinity) || PAR_NOM(a, b);
  return [...retenus].sort(ordre);
}

export const TAILLE_PAGE = 20;

export interface Page<T> {
  readonly elements: readonly T[];
  /** Numéro de la page affichée, à partir de 1. */
  readonly numero: number;
  readonly nombrePages: number;
  /** Rang du premier et du dernier élément affichés (à partir de 1) ; 0 et 0 pour une liste vide. */
  readonly premier: number;
  readonly dernier: number;
  readonly total: number;
}

/** Page demandée ; un numéro hors limites (liste raccourcie par un filtre) est ramené sur la page la plus proche. */
export function paginer<T>(elements: readonly T[], numero: number, taille = TAILLE_PAGE): Page<T> {
  const total = elements.length;
  const nombrePages = Math.max(1, Math.ceil(total / taille));
  const page = Math.min(nombrePages, Math.max(1, Math.trunc(numero)));
  const debut = (page - 1) * taille;
  const visibles = elements.slice(debut, debut + taille);
  return {
    elements: visibles,
    numero: page,
    nombrePages,
    premier: total === 0 ? 0 : debut + 1,
    dernier: debut + visibles.length,
    total,
  };
}

/**
 * Situation KYC d'une ligne : `null` si elle ne concerne pas le compte (seuls les prestataires soumettent une pièce),
 * sinon l'état des dossiers appliqué à ce prestataire. Sans dossier, il n'a rien soumis.
 */
export function kycDe(compte: Compte, dossiers: EtatChargement<DossiersParPrestataire>): EtatChargement<DossierKyc> | null {
  if (!estPrestataire(compte)) {
    return null;
  }
  if (dossiers.statut !== 'pret') {
    return dossiers;
  }
  return etatPret(dossiers.donnees.get(compte.id) ?? dossierNonSoumis(compte.id));
}
