import { disponiblesDabord } from '../../../../shared/services-publies/disponibilite';

/**
 * Profil public d'un prestataire, consulté par l'administration (`GET /users/{id}/profile`,
 * `PrestataireProfileResponse`) : ce que les clients voient de lui. Courriel et téléphone sont déjà dans l'annuaire.
 */
export interface ServicePublie {
  readonly id: string;
  readonly categorie: string;
  readonly titre: string;
  /** Tarif horaire en F CFA ; `null` = à discuter. */
  readonly tarif: number | null;
  readonly disponible: boolean;
}

export interface ProfilPublic {
  readonly prestataireId: string;
  readonly quartierNom: string | null;
  readonly noteMoyenne: number | null;
  readonly nbEvaluations: number;
  readonly services: readonly ServicePublie[];
}

const FORMAT_NOTE = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

export function libelleNote(profil: ProfilPublic): string {
  if (profil.noteMoyenne === null || profil.nbEvaluations === 0) {
    return 'Pas encore noté';
  }
  return `${FORMAT_NOTE.format(profil.noteMoyenne)} / 5 (${profil.nbEvaluations} avis)`;
}

/** Services disponibles d'abord ; l'ordre du serveur est conservé dans chaque groupe (tri stable). */
export function servicesDisponiblesDabord(profil: ProfilPublic): readonly ServicePublie[] {
  return disponiblesDabord(profil.services);
}
