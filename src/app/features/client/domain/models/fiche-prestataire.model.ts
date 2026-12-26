import { CategorieService } from '../../../../shared/categories/categorie-service';
import { AvisRecu } from './profil-client.model';

/** Un service publié par le prestataire, tel qu'un client le voit (`PrestataireProfileResponse.ServiceItem`). */
export interface ServiceFiche {
  readonly id: string;
  /** Code de catégorie ; une catégorie inconnue reste affichable (voir `presentationCategorie`). */
  readonly categorie: CategorieService | string;
  readonly titre: string;
  readonly description: string | null;
  /** Tarif horaire en francs CFA ; `null` = à discuter. */
  readonly tarif: number | null;
  readonly disponible: boolean;
}

/**
 * Fiche publique d'un prestataire, vue par un client (`GET /users/{id}/profile`) : identité, quartier, avis révélés et
 * services. Aucune coordonnée : le serveur renvoie aussi l'e-mail et le téléphone du prestataire (backend #81), qui ne
 * sont ni lus ni conservés ; la mise en relation passe par Kartier (demande, messagerie). Les avis, la moyenne et leur
 * nombre ne comptent que les évaluations révélées (double aveugle) : le serveur n'en renvoie pas d'autres.
 */
export interface FichePrestataire {
  readonly id: string;
  readonly nom: string;
  readonly photoUrl: string | null;
  /** « Nom, Ville » ; `null` si le prestataire ne l'a pas renseigné. */
  readonly quartierNom: string | null;
  /** Moyenne des notes révélées, de 1 à 5 ; `null` sans avis. */
  readonly noteMoyenne: number | null;
  readonly nbEvaluations: number;
  readonly services: readonly ServiceFiche[];
  /** Avis révélés des clients sur le prestataire, dans l'ordre du serveur. */
  readonly avis: readonly AvisRecu[];
}

export interface PresentationNote {
  /** Moyenne au dixième (« 4,3 »), ou « — » sans avis. */
  readonly valeur: string;
  /** Étoiles pleines sur 5 (moyenne arrondie). */
  readonly etoilesPleines: number;
  readonly libelleAccessible: string;
}

const FORMAT_NOTE = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const SANS_NOTE: PresentationNote = { valeur: '—', etoilesPleines: 0, libelleAccessible: 'Pas encore de note' };

/** Note des clients : la moyenne des avis révélés ; « pas encore de note » sans avis, jamais 0. */
export function presentationNote(fiche: FichePrestataire): PresentationNote {
  if (fiche.noteMoyenne === null || fiche.nbEvaluations === 0) {
    return SANS_NOTE;
  }
  const valeur = FORMAT_NOTE.format(fiche.noteMoyenne);
  return {
    valeur,
    etoilesPleines: Math.min(5, Math.max(0, Math.round(fiche.noteMoyenne))),
    libelleAccessible: `Note moyenne : ${valeur} sur 5`,
  };
}
