import { presentationCategorie } from '../../../shared/categories/categorie-service';
import { ClasseDensite } from '../domain/models/densite.model';
import { EchecHeatmap } from '../domain/models/echec-heatmap.model';
import {
  CouvertureHeatmap,
  Heatmap,
  PeriodeHeatmap,
  ReglesSatisfaction,
  SatisfactionQuartier,
} from '../domain/models/heatmap.model';
import { LigneQuartier, VueHeatmap } from '../domain/models/vue-heatmap.model';

/**
 * Textes de la carte des demandes : une seule source pour la page, le tableau, la légende et les repères de la carte
 * (mêmes mots partout). Nombres et dates en français (l'application n'a pas de `LOCALE_ID` fr : `Intl` explicite).
 */

const NOMBRE = new Intl.NumberFormat('fr-FR');
const POURCENTAGE = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const PERIODES: Readonly<Record<PeriodeHeatmap, { readonly long: string; readonly court: string }>> = {
  '7j': { long: '7 derniers jours', court: '7 jours' },
  '30j': { long: '30 derniers jours', court: '30 jours' },
  '90j': { long: '90 derniers jours', court: '90 jours' },
};

export function libellePeriode(periode: PeriodeHeatmap): string {
  return PERIODES[periode].long;
}

export function libelleCourtPeriode(periode: PeriodeHeatmap): string {
  return PERIODES[periode].court;
}

export function formatNombre(nombre: number): string {
  return NOMBRE.format(nombre);
}

/** « 0 demande », « 1 demande », « 7 demandes » (zéro et un au singulier, en français). */
export function nombreDemandes(nombre: number): string {
  return `${formatNombre(nombre)} ${nombre > 1 ? 'demandes' : 'demande'}`;
}

/** Libellé d'une catégorie reçue de l'API (un code inconnu reste lisible tel quel). */
export function libelleCategorie(code: string): string {
  return presentationCategorie(code).libelle;
}

/** « 05/01/2026 à 09:07 » : heure locale du serveur, comme toutes les dates de l'API. */
export function dateHeure(date: Date): string {
  return `${jour(date)} à ${heure(date)}`;
}

/** Nom de la mesure affichée : toutes les demandes, ou celles d'une catégorie. */
export function titreMesure(categorie: string | null): string {
  return categorie === null ? 'Demandes' : `Demandes (${libelleCategorie(categorie)})`;
}

/** Bornes d'une classe de la légende : « Aucune demande », « 7 », « 1 à 25 ». */
export function libelleClasse(classe: ClasseDensite): string {
  if (classe.teinte === 0) {
    return 'Aucune demande';
  }
  return classe.min === classe.max ? formatNombre(classe.min) : `${formatNombre(classe.min)} à ${formatNombre(classe.max)}`;
}

export interface PresentationSatisfaction {
  /** « 75,0 % » ou « Non calculée » : jamais un 0 % pour un taux que le serveur ne publie pas. */
  readonly valeur: string;
  /** Ce sur quoi le taux repose, ou pourquoi il n'est pas calculé. */
  readonly detail: string;
  readonly calculee: boolean;
}

export function presentationSatisfaction(satisfaction: SatisfactionQuartier, regles: ReglesSatisfaction): PresentationSatisfaction {
  if (satisfaction.statut === 'CALCULE') {
    const favorables = satisfaction.notesSatisfaisantes;
    return {
      valeur: `${POURCENTAGE.format(satisfaction.taux)} %`,
      detail: `${favorables} ${favorables > 1 ? 'notes' : 'note'} ${etoilesSatisfaisantes(regles)} sur ${satisfaction.notes}`,
      calculee: true,
    };
  }
  const notes = satisfaction.notes;
  return {
    valeur: 'Non calculée',
    detail: notes === 0 ? 'Aucune note sur la période' : `${notes} ${notes > 1 ? 'notes' : 'note'} sur ${regles.notesMinimales} requises`,
    calculee: false,
  };
}

/** « de 4 ou 5 étoiles » (règle actuelle), « de 5 étoiles », « de 3 à 5 étoiles ». */
function etoilesSatisfaisantes({ noteSatisfaisante }: ReglesSatisfaction): string {
  if (noteSatisfaisante >= 5) {
    return 'de 5 étoiles';
  }
  return noteSatisfaisante === 4 ? 'de 4 ou 5 étoiles' : `de ${noteSatisfaisante} à 5 étoiles`;
}

/** Règle du taux, d'après les règles envoyées par le serveur (note sous le tableau). */
export function texteRegleSatisfaction(regles: ReglesSatisfaction): string {
  return (
    `Satisfaction : part des notes ${etoilesSatisfaisantes(regles)} parmi les notes des clients révélées sur la période, ` +
    `publiée à partir de ${regles.notesMinimales} notes.`
  );
}

export function texteFenetre(heatmap: Heatmap): string {
  return `Du ${dateHeure(heatmap.debut)} au ${dateHeure(heatmap.calculeLe)}`;
}

/** Date du calcul et prochaine mise à jour possible (le serveur sert ce calcul depuis son cache jusque-là). */
export function texteFraicheur(heatmap: Heatmap): string {
  const memeJour = jour(heatmap.calculeLe) === jour(heatmap.valableJusqua);
  const prochaine = memeJour ? `à ${heure(heatmap.valableJusqua)}` : `le ${dateHeure(heatmap.valableJusqua)}`;
  return `Calculée le ${dateHeure(heatmap.calculeLe)} · mise à jour au plus tôt ${prochaine}`;
}

/** Demandes de la période et celles que la carte ne montre pas : la carte ne se lit pas comme exhaustive. */
export function texteCouverture(couverture: CouvertureHeatmap): string {
  if (couverture.demandes === 0) {
    return 'Aucune demande sur la période.';
  }
  const total = `${nombreDemandes(couverture.demandes)} sur la période`;
  const horsCarte = couverture.sansCoordonnees + couverture.horsZone;
  if (horsCarte === 0) {
    return couverture.demandes > 1 ? `${total}, toutes sur la carte.` : `${total}, sur la carte.`;
  }
  const raisons = [
    couverture.sansCoordonnees > 0 ? `${formatNombre(couverture.sansCoordonnees)} sans position` : null,
    couverture.horsZone > 0 ? `${formatNombre(couverture.horsZone)} hors des zones des quartiers` : null,
  ].filter((raison): raison is string => raison !== null);
  return `${total}, dont ${formatNombre(horsCarte)} hors carte : ${raisons.join(', ')}.`;
}

/** Nom accessible d'un repère de la carte : « Angré : 7 demandes », « Angré : 3 demandes (Plomberie) ». */
export function nomZone(ligne: LigneQuartier, categorie: string | null): string {
  const filtre = categorie === null ? '' : ` (${libelleCategorie(categorie)})`;
  return `${ligne.quartier.nom} : ${nombreDemandes(ligne.demandes)}${filtre}`;
}

/** Lignes de l'infobulle d'une zone (survol, focus, toucher) : les mêmes informations que la ligne du tableau. */
export function detailsZone(ligne: LigneQuartier, categorie: string | null, regles: ReglesSatisfaction): string[] {
  const { quartier } = ligne;
  const details = [quartier.ville.trim() === '' ? quartier.nom : `${quartier.nom}, ${quartier.ville}`];
  details.push(
    categorie === null
      ? nombreDemandes(ligne.demandes)
      : `${nombreDemandes(ligne.demandes)} (${libelleCategorie(categorie)}) sur ${formatNombre(quartier.demandes)} au total`,
  );
  if (quartier.categorieDominante !== null) {
    details.push(`Catégorie dominante : ${libelleCategorie(quartier.categorieDominante)}`);
  }
  const satisfaction = presentationSatisfaction(quartier.satisfaction, regles);
  details.push(
    satisfaction.calculee
      ? `Satisfaction : ${satisfaction.valeur} (${satisfaction.detail})`
      : `Satisfaction : non calculée (${minuscule(satisfaction.detail)})`,
  );
  return details;
}

/** Annonce de la vue affichée, lue par les lecteurs d'écran après un chargement ou un changement de filtre. */
export function annonceVue(heatmap: Heatmap, vue: VueHeatmap, categorie: string | null): string {
  const titre = `Carte des ${libellePeriode(heatmap.periode)}${categorie === null ? '' : `, ${libelleCategorie(categorie)}`}`;
  const quartiers = vue.quartiersAvecDemandes;
  if (vue.demandesSurCarte === 0) {
    return `${titre} : aucune demande sur la carte (${heatmap.quartiers.length} ${heatmap.quartiers.length > 1 ? 'quartiers' : 'quartier'}).`;
  }
  return `${titre} : ${nombreDemandes(vue.demandesSurCarte)} dans ${quartiers} ${quartiers > 1 ? 'quartiers' : 'quartier'} sur ${heatmap.quartiers.length}.`;
}

/** Message d'un échec de lecture : le motif d'un refus du serveur, jamais le message d'une erreur interne. */
export function messageEchec(echec: EchecHeatmap): string {
  switch (echec.type) {
    case 'HORS_LIGNE':
      return 'Serveur injoignable. Vérifiez votre connexion puis réessayez.';
    case 'ACCES_REFUSE':
      return `Accès refusé : ${precision(echec.motif, 'Accès refusé') ?? 'la carte des demandes est réservée aux administrateurs actifs.'}`;
    case 'REFUSEE': {
      const motif = precision(echec.motif, 'Demande refusée');
      return motif === null ? 'Le serveur a refusé la demande.' : `Demande refusée : ${motif}`;
    }
    case 'INDISPONIBLE':
      return 'Le serveur n’a pas pu calculer la carte. Réessayez dans un instant.';
    case 'REPONSE_ILLISIBLE':
      return 'Réponse inattendue du serveur : la carte ne peut pas être affichée.';
  }
}

/**
 * Ce que le motif d'un refus ajoute à l'en-tête que la page écrit déjà : sans cet en-tête s'il le répète (le 403 générique
 * du serveur dit seulement « Accès refusé »), avec une minuscule initiale ; `null` s'il ne reste rien.
 */
function precision(motif: string | null, entete: string): string | null {
  if (motif === null) {
    return null;
  }
  const reste = motif.trim().replace(new RegExp(`^${entete}\\s*[:.!]?\\s*`, 'i'), '').trim();
  return reste === '' ? null : minuscule(reste);
}

function jour(date: Date): string {
  return `${deux(date.getDate())}/${deux(date.getMonth() + 1)}/${date.getFullYear()}`;
}

function heure(date: Date): string {
  return `${deux(date.getHours())}:${deux(date.getMinutes())}`;
}

function deux(nombre: number): string {
  return String(nombre).padStart(2, '0');
}

function minuscule(texte: string): string {
  return texte.charAt(0).toLowerCase() + texte.slice(1);
}
