import { unCompte, unDossierKyc } from '../testing/donnees';
import { refus, validation } from '../domain/models/dossier-kyc.model';
import {
  confirmationActivation,
  confirmationDecision,
  confirmationVerification,
  messageApresActivation,
  messageApresDecision,
  messageApresVerification,
} from './actions-comptes';

describe('Actions sur les comptes : confirmations et retours', () => {
  const awa = unCompte({ nom: 'Awa Koné', role: 'PRESTATAIRE' });
  const koffi = unCompte({ nom: 'Koffi Aka', role: 'CLIENT' });

  describe('activation', () => {
    it('demande confirmation avant de désactiver, en disant ce que cela coupe, sans rien promettre de faux', () => {
      const demande = confirmationActivation(awa);
      expect(demande.titre).toBe('Désactiver le compte de Awa Koné ?');
      expect(demande.ton).toBe('danger');
      expect(demande.confirmer).toBe('Désactiver le compte');
      expect(demande.message).toBe('Awa Koné ne pourra plus se connecter à Kartier.');
      expect(demande.consequences).toEqual([
        'Ses services n’apparaissent plus dans la recherche, et il ne peut plus en publier.',
        'Une session déjà ouverte reste valide jusqu’à son expiration.',
        'Vous pourrez réactiver le compte à tout moment.',
      ]);
    });

    it('adapte les conséquences à un client', () => {
      expect(confirmationActivation(koffi).consequences).toEqual([
        'Il ne peut plus envoyer de demande.',
        'Une session déjà ouverte reste valide jusqu’à son expiration.',
        'Vous pourrez réactiver le compte à tout moment.',
      ]);
    });

    it('demande aussi confirmation avant de réactiver', () => {
      const demande = confirmationActivation(unCompte({ nom: 'Awa Koné', role: 'PRESTATAIRE', actif: false }));
      expect(demande.titre).toBe('Réactiver le compte de Awa Koné ?');
      expect(demande.ton).toBe('principal');
      expect(demande.confirmer).toBe('Réactiver le compte');
      expect(demande.message).toBe('Awa Koné pourra de nouveau se connecter à Kartier.');
      expect(demande.consequences).toEqual(['Ses services disponibles réapparaissent dans la recherche.']);
      expect(confirmationActivation(unCompte({ role: 'CLIENT', actif: false })).consequences).toEqual([]);
    });

    it('confirme le résultat obtenu, ou signale que le compte avait changé entre-temps', () => {
      expect(messageApresActivation(awa, unCompte({ actif: false }))).toBe('Compte de Awa Koné désactivé.');
      const inactif = unCompte({ nom: 'Awa Koné', actif: false });
      expect(messageApresActivation(inactif, unCompte({ actif: true }))).toBe('Compte de Awa Koné réactivé.');
      expect(messageApresActivation(awa, unCompte({ actif: true }))).toBe(
        'Le compte de Awa Koné avait changé entre-temps : il est maintenant actif. Vérifiez avant de recommencer.',
      );
      expect(messageApresActivation(inactif, unCompte({ actif: false }))).toBe(
        'Le compte de Awa Koné avait changé entre-temps : il est maintenant désactivé. Vérifiez avant de recommencer.',
      );
    });
  });

  describe('badge « vérifié »', () => {
    it('demande confirmation avant de l’accorder, et prévient si la pièce d’identité n’est pas validée', () => {
      const demande = confirmationVerification(awa, unDossierKyc({ statut: 'PENDING' }));
      expect(demande.titre).toBe('Marquer Awa Koné comme vérifié ?');
      expect(demande.ton).toBe('principal');
      expect(demande.confirmer).toBe('Marquer comme vérifié');
      expect(demande.message).toBe('Le badge « vérifié » est montré aux clients dans les résultats de recherche.');
      expect(demande.consequences).toEqual([
        'Il compte dans le Trust Score (critère « Compte vérifié par Kartier »).',
        'Attention : sa pièce d’identité n’a pas été validée (À examiner).',
      ]);
    });

    it('ne prévient de rien si la pièce est validée, ou si son statut est inconnu', () => {
      const attendu = ['Il compte dans le Trust Score (critère « Compte vérifié par Kartier »).'];
      expect(confirmationVerification(awa, unDossierKyc({ statut: 'APPROVED' })).consequences).toEqual(attendu);
      expect(confirmationVerification(awa, null).consequences).toEqual(attendu);
    });

    it('nomme le statut de la pièce dans l’avertissement', () => {
      expect(confirmationVerification(awa, unDossierKyc({ statut: 'NOT_SUBMITTED' })).consequences?.[1])
        .toBe('Attention : sa pièce d’identité n’a pas été validée (Non soumise).');
    });

    it('demande confirmation avant de le retirer', () => {
      const demande = confirmationVerification(unCompte({ nom: 'Awa Koné', verifie: true }), null);
      expect(demande.titre).toBe('Retirer la vérification de Awa Koné ?');
      expect(demande.ton).toBe('danger');
      expect(demande.confirmer).toBe('Retirer la vérification');
      expect(demande.message).toBe('Le badge « vérifié » ne sera plus montré aux clients.');
      expect(demande.consequences).toEqual(['Son Trust Score perd le critère « Compte vérifié par Kartier ».']);
    });

    it('confirme le résultat obtenu, ou signale que le compte avait changé entre-temps', () => {
      expect(messageApresVerification(awa, unCompte({ verifie: true }))).toBe('Awa Koné est maintenant vérifié.');
      const verifie = unCompte({ nom: 'Awa Koné', verifie: true });
      expect(messageApresVerification(verifie, unCompte({ verifie: false }))).toBe('Vérification retirée à Awa Koné.');
      expect(messageApresVerification(awa, unCompte({ verifie: false }))).toBe(
        'Le compte de Awa Koné avait changé entre-temps : il est maintenant non vérifié. Vérifiez avant de recommencer.',
      );
      expect(messageApresVerification(verifie, unCompte({ verifie: true }))).toBe(
        'Le compte de Awa Koné avait changé entre-temps : il est maintenant vérifié. Vérifiez avant de recommencer.',
      );
    });
  });

  describe('décision sur la pièce d’identité', () => {
    it('confirme une validation : définitive, notifiée, sans effet sur le badge « vérifié »', () => {
      const demande = confirmationDecision(awa, validation());
      expect(demande.titre).toBe('Valider la pièce d’identité de Awa Koné ?');
      expect(demande.ton).toBe('principal');
      expect(demande.confirmer).toBe('Valider la pièce');
      expect(demande.message).toBe('La validation est définitive : la pièce ne pourra plus être réexaminée.');
      expect(demande.consequences).toEqual([
        'Awa Koné reçoit la notification « Identité vérifiée ».',
        'Le badge « vérifié » du compte ne change pas : il s’accorde à part.',
      ]);
    });

    it('confirme un refus en montrant le motif qui sera transmis', () => {
      const demande = confirmationDecision(awa, refus('Photo floue'));
      expect(demande.titre).toBe('Refuser la pièce d’identité de Awa Koné ?');
      expect(demande.ton).toBe('danger');
      expect(demande.confirmer).toBe('Refuser la pièce');
      expect(demande.message).toBe('Awa Koné est notifié avec ce motif : « Photo floue »');
      expect(demande.consequences).toEqual(['Il pourra soumettre une nouvelle pièce.']);
    });

    it('annonce la décision enregistrée', () => {
      expect(messageApresDecision(awa, unDossierKyc({ statut: 'APPROVED' }))).toBe('Pièce d’identité de Awa Koné validée.');
      expect(messageApresDecision(awa, unDossierKyc({ statut: 'REJECTED' }))).toBe('Pièce d’identité de Awa Koné refusée.');
      expect(messageApresDecision(awa, unDossierKyc({ statut: 'PENDING' }))).toBe('Pièce d’identité de Awa Koné : À examiner.');
    });
  });
});
