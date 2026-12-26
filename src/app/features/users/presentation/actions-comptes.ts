import { DemandeConfirmation } from '../../../shared/confirmation/confirmation';
import { Compte, estPrestataire } from '../domain/models/compte.model';
import { DecisionKyc, DossierKyc, presentationKyc } from '../domain/models/dossier-kyc.model';

/**
 * Textes des actions de l'administration sur les comptes : ce qu'il faut confirmer (et ses conséquences, telles que le
 * backend les applique), puis ce qui a été obtenu. Les API d'activation et de vérification sont des bascules : le
 * résultat est comparé à l'intention, pour signaler un compte modifié entre-temps par un autre administrateur.
 */

const SESSION_OUVERTE = 'Une session déjà ouverte reste valide jusqu’à son expiration.';

/** Désactivation (danger) ou réactivation (principale). Conséquences : `LoginUserService`, recherche (#13), publication. */
export function confirmationActivation(compte: Compte): DemandeConfirmation {
  if (compte.actif) {
    return {
      titre: `Désactiver le compte de ${compte.nom} ?`,
      message: `${compte.nom} ne pourra plus se connecter à Kartier.`,
      consequences: [
        estPrestataire(compte)
          ? 'Ses services n’apparaissent plus dans la recherche, et il ne peut plus en publier.'
          : 'Il ne peut plus envoyer de demande.',
        SESSION_OUVERTE,
        'Vous pourrez réactiver le compte à tout moment.',
      ],
      confirmer: 'Désactiver le compte',
      ton: 'danger',
    };
  }
  return {
    titre: `Réactiver le compte de ${compte.nom} ?`,
    message: `${compte.nom} pourra de nouveau se connecter à Kartier.`,
    consequences: estPrestataire(compte) ? ['Ses services disponibles réapparaissent dans la recherche.'] : [],
    confirmer: 'Réactiver le compte',
    ton: 'principal',
  };
}

function compteChange(compte: Compte, etat: string): string {
  return `Le compte de ${compte.nom} avait changé entre-temps : il est maintenant ${etat}. Vérifiez avant de recommencer.`;
}

export function messageApresActivation(avant: Compte, enregistre: Compte): string {
  if (enregistre.actif === avant.actif) {
    return compteChange(avant, enregistre.actif ? 'actif' : 'désactivé');
  }
  return `Compte de ${avant.nom} ${enregistre.actif ? 'réactivé' : 'désactivé'}.`;
}

const CRITERE_VERIFICATION = '« Compte vérifié par Kartier »';

/**
 * Accorder (principale) ou retirer (danger) le badge « vérifié ». Le dossier KYC, s'il est connu, sert à prévenir que
 * la pièce d'identité n'a pas été validée : le backend ne relie pas encore les deux (#38).
 */
export function confirmationVerification(compte: Compte, dossier: DossierKyc | null): DemandeConfirmation {
  if (compte.verifie) {
    return {
      titre: `Retirer la vérification de ${compte.nom} ?`,
      message: 'Le badge « vérifié » ne sera plus montré aux clients.',
      consequences: [`Son Trust Score perd le critère ${CRITERE_VERIFICATION}.`],
      confirmer: 'Retirer la vérification',
      ton: 'danger',
    };
  }
  const consequences = [`Il compte dans le Trust Score (critère ${CRITERE_VERIFICATION}).`];
  if (dossier !== null && dossier.statut !== 'APPROVED') {
    consequences.push(`Attention : sa pièce d’identité n’a pas été validée (${presentationKyc(dossier.statut).libelle}).`);
  }
  return {
    titre: `Marquer ${compte.nom} comme vérifié ?`,
    message: 'Le badge « vérifié » est montré aux clients dans les résultats de recherche.',
    consequences,
    confirmer: 'Marquer comme vérifié',
    ton: 'principal',
  };
}

export function messageApresVerification(avant: Compte, enregistre: Compte): string {
  if (enregistre.verifie === avant.verifie) {
    return compteChange(avant, enregistre.verifie ? 'vérifié' : 'non vérifié');
  }
  return enregistre.verifie ? `${avant.nom} est maintenant vérifié.` : `Vérification retirée à ${avant.nom}.`;
}

/** Décision sur la pièce d'identité (`DeciderKycService` : notification au prestataire, `verifie` inchangé). */
export function confirmationDecision(compte: Compte, decision: DecisionKyc): DemandeConfirmation {
  if (decision.statut === 'APPROVED') {
    return {
      titre: `Valider la pièce d’identité de ${compte.nom} ?`,
      message: 'La validation est définitive : la pièce ne pourra plus être réexaminée.',
      consequences: [
        `${compte.nom} reçoit la notification « Identité vérifiée ».`,
        'Le badge « vérifié » du compte ne change pas : il s’accorde à part.',
      ],
      confirmer: 'Valider la pièce',
      ton: 'principal',
    };
  }
  return {
    titre: `Refuser la pièce d’identité de ${compte.nom} ?`,
    message: `${compte.nom} est notifié avec ce motif : « ${decision.motif} »`,
    consequences: ['Il pourra soumettre une nouvelle pièce.'],
    confirmer: 'Refuser la pièce',
    ton: 'danger',
  };
}

export function messageApresDecision(compte: Compte, dossier: DossierKyc): string {
  switch (dossier.statut) {
    case 'APPROVED':
      return `Pièce d’identité de ${compte.nom} validée.`;
    case 'REJECTED':
      return `Pièce d’identité de ${compte.nom} refusée.`;
    default:
      return `Pièce d’identité de ${compte.nom} : ${presentationKyc(dossier.statut).libelle}.`;
  }
}
