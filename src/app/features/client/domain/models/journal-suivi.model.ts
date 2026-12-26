import { formaterFcfa } from '../../../../shared/format/montant-fcfa';
import { instantServeur } from '../../../../shared/format/date-serveur';
import { DemandeClient } from './demande-client.model';
import { Devis } from './devis.model';
import { Sequestre } from './sequestre.model';

/** Un évènement daté du suivi d'une demande. */
export interface EvenementSuivi {
  /** Date-heure locale du serveur (ISO 8601 sans fuseau). */
  readonly date: string;
  readonly libelle: string;
  readonly icone: string;
}

const CHANGEMENTS_DE_STATUT: Readonly<Record<string, { libelle: string; icone: string }>> = {
  EN_COURS: { libelle: 'Demande acceptée par le prestataire', icone: 'handshake' },
  TERMINEE: { libelle: 'Prestation marquée terminée', icone: 'task_alt' },
  ANNULEE: { libelle: 'Demande annulée', icone: 'cancel' },
};

const CLOTURES_DE_DEVIS: Readonly<Record<string, { libelle: string; icone: string }>> = {
  ACCEPTE: { libelle: 'Devis accepté', icone: 'check_circle' },
  REFUSE: { libelle: 'Devis refusé', icone: 'block' },
  REMPLACE: { libelle: 'Devis remplacé par une nouvelle proposition', icone: 'swap_horiz' },
};

const REGLEMENTS: Readonly<Record<string, string>> = {
  RELEASED: 'Fonds versés au prestataire',
  REFUNDED: 'Fonds remboursés',
  SPLIT: 'Fonds répartis',
  CANCELLED: 'Séquestre annulé',
};

/**
 * Journal daté d'une demande, du plus ancien au plus récent, construit UNIQUEMENT à partir de dates que le backend
 * conserve : envoi et dernier changement de statut de la demande, proposition et clôture de chaque devis, ouverture,
 * encaissement, clôture et transmission du règlement du séquestre. Un évènement sans date n'y figure pas (rien n'est
 * estimé) ; les dates intermédiaires des statuts ne sont pas conservées (backend #56).
 */
export function journalSuivi(
  demande: DemandeClient,
  devis: readonly Devis[],
  sequestre: Sequestre | null,
): readonly EvenementSuivi[] {
  const evenements: EvenementSuivi[] = [];
  if (demande.createdAt !== null) {
    evenements.push({ date: demande.createdAt, libelle: 'Demande envoyée', icone: 'send' });
  }

  const changement = CHANGEMENTS_DE_STATUT[demande.statut];
  if (changement !== undefined && demande.updatedAt !== null) {
    evenements.push({ date: demande.updatedAt, ...changement });
  }

  // Devis du plus ancien au plus récent : au même instant, le remplacement d'un devis précède la nouvelle proposition.
  for (const d of trierParDate(devis, (x) => x.proposeLe)) {
    evenements.push({ date: d.proposeLe, libelle: `Devis de ${formaterFcfa(d.montantXof)} proposé`, icone: 'request_quote' });
    const cloture = CLOTURES_DE_DEVIS[d.statut];
    if (cloture !== undefined && d.clotureLe !== null) {
      evenements.push({ date: d.clotureLe, ...cloture });
    }
  }

  if (sequestre !== null) {
    evenements.push({ date: sequestre.creeLe, libelle: 'Séquestre ouvert : paiement attendu', icone: 'lock_clock' });
    if (sequestre.encaisseLe !== null) {
      evenements.push({ date: sequestre.encaisseLe, libelle: 'Paiement reçu par Kartier', icone: 'savings' });
    }
    const reglement = REGLEMENTS[sequestre.statut];
    if (reglement !== undefined && sequestre.closLe !== null) {
      evenements.push({ date: sequestre.closLe, libelle: reglement, icone: 'account_balance_wallet' });
    }
    if (sequestre.reglementTransmisLe !== null) {
      evenements.push({ date: sequestre.reglementTransmisLe, libelle: 'Ordre de versement transmis au prestataire de paiement', icone: 'outbox' });
    }
  }

  return trierParDate(evenements, (e) => e.date);
}

/** Tri stable du plus ancien au plus récent ; une date illisible va en fin, sans être perdue. */
function trierParDate<T>(elements: readonly T[], date: (element: T) => string): readonly T[] {
  return elements
    .map((element, rang) => ({ element, rang, t: instantServeur(date(element))?.getTime() ?? Number.POSITIVE_INFINITY }))
    .sort((a, b) => (a.t === b.t ? a.rang - b.rang : a.t < b.t ? -1 : 1))
    .map(({ element }) => element);
}
