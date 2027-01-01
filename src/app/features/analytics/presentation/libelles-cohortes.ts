import { ClasseRetention } from '../domain/models/classe-retention.model';
import { FenetreJalon, ReglesRetention, SegmentCohortes } from '../domain/models/cohortes.model';
import { EchecCohortes } from '../domain/models/echec-cohortes.model';
import { Mois, memeMois } from '../domain/models/mois.model';
import { MOIS_MAX, MotifRefusPlage, PREMIER_MOIS, PlageCohortes } from '../domain/models/plage-cohortes.model';
import { CelluleRetention, VueCohortes } from '../domain/models/vue-cohortes.model';
import { formatNombre, formatTaux, jour, libelleMois, libelleMoisDe, precisionMotif } from './format-analytics';

/**
 * Textes des cohortes : une seule source pour la page, la matrice, la légende, les filtres et les annonces (mêmes mots
 * partout). Toute valeur de la matrice est écrite : la couleur ne porte jamais l'information seule.
 */

const SEGMENTS: Readonly<Record<SegmentCohortes, { readonly bouton: string; readonly groupe: string; readonly vide: string }>> = {
  ensemble: { bouton: 'Tous', groupe: 'de tous les inscrits', vide: 'Aucune inscription' },
  clients: { bouton: 'Clients', groupe: 'des clients', vide: 'Aucun client inscrit' },
  prestataires: { bouton: 'Prestataires', groupe: 'des prestataires', vide: 'Aucun prestataire inscrit' },
};

/** Libellé du bouton du filtre. */
export function libelleSegment(segment: SegmentCohortes): string {
  return SEGMENTS[segment].bouton;
}

/** « J+30 » : N est la fin de la fenêtre du jalon, en jours après l'inscription. */
export function libelleJalon(fenetre: FenetreJalon): string {
  return `J+${fenetre.finJours}`;
}

/** « 0 inscrit », « 1 inscrit », « 12 inscrits » (zéro et un au singulier, en français). */
export function nombreInscrits(nombre: number): string {
  return accorder(nombre, 'inscrit', 'inscrits');
}

/** « de janvier 2026 à décembre 2026 », « d’août 2026 à septembre 2026 », « en avril 2026 » (un seul mois). */
export function libellePlage(plage: PlageCohortes): string {
  if (memeMois(plage.depuis, plage.jusqua)) {
    return `en ${libelleMois(plage.depuis)}`;
  }
  return `${libelleMoisDe(plage.depuis)} à ${libelleMois(plage.jusqua)}`;
}

/** Titre (légende) de la matrice : le segment, l'axe des lignes et la plage. */
export function titreMatrice(segment: SegmentCohortes, plage: PlageCohortes): string {
  return `Rétention ${SEGMENTS[segment].groupe} par mois d’inscription, ${libellePlage(plage)}`;
}

export interface TexteCellule {
  /** Le taux (« 50,0 % »), « En cours » ou « Aucun inscrit » : jamais 0 % pour une mesure qui n'existe pas. */
  readonly valeur: string;
  /** Les effectifs d'une mesure, ou la date à partir de laquelle un jalon en cours sera mesurable. */
  readonly detail: string | null;
}

export function texteCellule({ retention, inscrits }: CelluleRetention): TexteCellule {
  switch (retention.statut) {
    case 'MESUREE':
      return {
        valeur: formatTaux(retention.taux),
        detail: `${accorder(retention.actifs, 'actif', 'actifs')} sur ${formatNombre(inscrits)}`,
      };
    case 'EN_COURS':
      return { valeur: 'En cours', detail: `dès le ${jour(retention.observableLe)}` };
    case 'SANS_INSCRIT':
      return { valeur: 'Aucun inscrit', detail: null };
  }
}

/** Bornes d'une classe de la légende, au dixième près (les taux du serveur sont au dixième). */
export function libelleClasse(classe: ClasseRetention): string {
  if (classe.min === 0) {
    return `Moins de ${formatPourcentEntier(classe.sousLe!)}`;
  }
  if (classe.sousLe === null) {
    return `${formatPourcentEntier(classe.min)} et plus`;
  }
  return `${formatNombre(classe.min)} à ${formatTaux(classe.sousLe - 0.1)}`;
}

/** Règle d'activité (note sous la matrice), d'après les règles envoyées par le serveur. */
export function texteRegle(regles: ReglesRetention): string {
  const jalons = regles.jalons.map(libelleJalon);
  const enumeration = jalons.length > 1 ? `${jalons.slice(0, -1).join(', ')} ou ${jalons[jalons.length - 1]}` : jalons[0];
  const fenetre =
    regles.fenetreActiviteJours === 1 ? 'le jour qui précède' : `les ${formatNombre(regles.fenetreActiviteJours)} jours qui précèdent`;
  return (
    `Actif à ${enumeration} : au moins une action dans ${fenetre} ce jalon (demande, message, devis, note, ` +
    'offre de service, pièce d’identité, litige, paiement). Les connexions ne sont pas comptées. Un jalon est mesuré une ' +
    'fois atteint par tous les inscrits du mois ; avant, il est « en cours ».'
  );
}

/** Résumé : inscrits de la plage, par type d'utilisateur. */
export function texteResume(inscrits: Readonly<Record<SegmentCohortes, number>>, plage: PlageCohortes): string {
  return (
    `${nombreInscrits(inscrits.ensemble)} ${libellePlage(plage)} : ` +
    `${accorder(inscrits.clients, 'client', 'clients')} et ${accorder(inscrits.prestataires, 'prestataire', 'prestataires')}.`
  );
}

/** Segment sans inscrit sur toute la plage (la matrice n'aurait que des cases vides). */
export function texteVide(vue: VueCohortes): string {
  return `${SEGMENTS[vue.segment].vide} ${libellePlage(vue.plage)}.`;
}

/** Annonce polie d'une lecture en cours (`null` : la plage par défaut du serveur, pas encore connue). */
export function annonceChargement(plage: PlageCohortes | null): string {
  return plage === null ? 'Chargement des cohortes…' : `Chargement des cohortes ${libellePlage(plage)}…`;
}

/** Annonce polie de la vue affichée, après un chargement ou un changement de filtre. */
export function annonceVue(vue: VueCohortes): string {
  const inscrits = vue.inscrits === 0 ? 'aucun inscrit' : nombreInscrits(vue.inscrits);
  return `Rétention ${SEGMENTS[vue.segment].groupe} ${libellePlage(vue.plage)} : ${inscrits}.`;
}

/** Message d'un échec de lecture : le motif d'un refus du serveur, jamais le message d'une erreur interne. */
export function messageEchec(echec: EchecCohortes): string {
  switch (echec.type) {
    case 'HORS_LIGNE':
      return 'Serveur injoignable. Vérifiez votre connexion puis réessayez.';
    case 'ACCES_REFUSE':
      return `Accès refusé : ${precisionMotif(echec.motif, 'Accès refusé') ?? 'les cohortes sont réservées aux administrateurs actifs.'}`;
    case 'PLAGE_REFUSEE': {
      const motif = precisionMotif(echec.motif, 'Période refusée');
      return motif === null ? 'Période refusée par le serveur.' : `Période refusée par le serveur : ${motif}`;
    }
    case 'REFUSEE': {
      const motif = precisionMotif(echec.motif, 'Demande refusée');
      return motif === null ? 'Le serveur a refusé la demande.' : `Demande refusée : ${motif}`;
    }
    case 'INDISPONIBLE': {
      const message = 'Le serveur n’a pas pu calculer les cohortes. Réessayez dans un instant.';
      return echec.reference === null ? message : `${message} Référence pour le support : ${echec.reference}.`;
    }
    case 'REPONSE_ILLISIBLE':
      return 'Réponse inattendue du serveur : les cohortes ne peuvent pas être affichées.';
  }
}

/** Message d'une saisie de période refusée, sous le champ concerné. */
export function messageErreurPlage(motif: MotifRefusPlage, moisCourant: Mois): string {
  switch (motif) {
    case 'VIDE':
      return 'Indiquez un mois.';
    case 'FORMAT':
      return 'Mois attendu au format AAAA-MM, par exemple 2026-01.';
    case 'APRES_MOIS_COURANT':
      return `Au plus le mois en cours (${libelleMois(moisCourant)}).`;
    case 'ORDRE':
      return 'Le premier mois doit précéder le dernier.';
    case 'AVANT_PREMIER_MOIS':
      return `Aucune cohorte avant ${libelleMois(PREMIER_MOIS)}.`;
    case 'TROP_LONGUE':
      return `Au plus ${MOIS_MAX} mois à la fois.`;
  }
}

/** « 0 actif », « 1 actif », « 2 actifs ». */
function accorder(nombre: number, singulier: string, pluriel: string): string {
  return `${formatNombre(nombre)} ${nombre > 1 ? pluriel : singulier}`;
}

function formatPourcentEntier(valeur: number): string {
  return `${formatNombre(valeur)}\u202f%`;
}

