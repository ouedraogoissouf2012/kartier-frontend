import { ContratNotificationsInvalide, versBoite, versNombreNonLues } from './contrat-notifications-api';

/** `NotificationResponse` telle que le backend la sérialise (`LocalDateTime` sans fuseau, fraction variable). */
const brute = (surcharges: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: '7f1c2a4e-0000-4000-8000-000000000001',
  titre: 'Nouveau devis',
  message: 'Koffi vous propose un devis de 15 000 FCFA.',
  lue: false,
  createdAt: '2026-12-26T09:30:12.3018407',
  ...surcharges,
});

describe('Contrat de l’API des notifications', () => {
  describe('versBoite (GET /notifications)', () => {
    it('traduit chaque notification, dans l’ordre du serveur, avec sa date lue comme une heure locale', () => {
      const boite = versBoite([
        brute(),
        brute({ id: 'b', titre: 'Paiement reçu', message: 'Votre paiement est sécurisé.', lue: true, createdAt: '2026-12-25T18:05:00' }),
      ]);
      expect(boite.length).toBe(2);
      expect(boite[0]).toEqual({
        id: '7f1c2a4e-0000-4000-8000-000000000001',
        titre: 'Nouveau devis',
        message: 'Koffi vous propose un devis de 15 000 FCFA.',
        lue: false,
        recueLe: new Date(2026, 11, 26, 9, 30, 12, 301),
      });
      expect(boite[1].id).toBe('b');
      expect(boite[1].lue).toBeTrue();
      expect(boite[1].recueLe).toEqual(new Date(2026, 11, 25, 18, 5, 0));
    });

    it('accepte une boîte vide', () => {
      expect(versBoite([])).toEqual([]);
    });

    it('ignore un champ inconnu (un type de notification ajouté plus tard au serveur, backend #87)', () => {
      const [notification] = versBoite([brute({ type: 'PAIEMENT' })]);
      expect(Object.keys(notification).sort()).toEqual(['id', 'lue', 'message', 'recueLe', 'titre']);
    });

    it('ne recopie que les champs nommés du contrat', () => {
      const [notification] = versBoite([brute({ destinataireId: 'u-1' })]);
      expect('destinataireId' in notification).toBeFalse();
    });

    const illisibles: readonly [string, unknown][] = [
      ['un corps qui n’est pas une liste', { notifications: [] }],
      ['un corps vide', null],
      ['un élément qui n’est pas un objet', ['texte']],
      ['un élément nul', [null]],
      ['un identifiant absent', [brute({ id: undefined })]],
      ['un identifiant vide', [brute({ id: '' })]],
      ['un identifiant numérique', [brute({ id: 12 })]],
      ['un titre absent', [brute({ titre: undefined })]],
      ['un titre nul', [brute({ titre: null })]],
      ['un message absent', [brute({ message: undefined })]],
      ['un message numérique', [brute({ message: 3 })]],
      ['un état « lue » absent', [brute({ lue: undefined })]],
      ['un état « lue » en texte', [brute({ lue: 'false' })]],
      ['un état « lue » numérique', [brute({ lue: 0 })]],
      ['une date absente', [brute({ createdAt: undefined })]],
      ['une date nulle', [brute({ createdAt: null })]],
      ['une date mal formée', [brute({ createdAt: '26/12/2026 09:30' })]],
      ['une date impossible', [brute({ createdAt: '2026-02-30T09:30:00' })]],
      ['une date numérique', [brute({ createdAt: 1766741412000 })]],
    ];
    for (const [cas, corps] of illisibles) {
      it(`refuse ${cas} : une boîte illisible est un échec, jamais une boîte vide ou complétée`, () => {
        expect(() => versBoite(corps)).toThrowError(ContratNotificationsInvalide);
      });
    }

    it('refuse une notification présente deux fois', () => {
      expect(() => versBoite([brute({ id: 'a' }), brute({ id: 'b' }), brute({ id: 'a' })])).toThrowError(
        ContratNotificationsInvalide,
        /a.*deux fois/,
      );
    });
  });

  describe('versNombreNonLues (GET /notifications/count)', () => {
    it('lit {"nonLues": n}', () => {
      expect(versNombreNonLues({ nonLues: 3 })).toBe(3);
      expect(versNombreNonLues({ nonLues: 0 })).toBe(0);
    });

    const illisibles: readonly [string, unknown][] = [
      ['un corps vide', null],
      ['un nombre nu', 3],
      ['une liste', [3]],
      ['un champ absent', {}],
      ['un nombre en texte', { nonLues: '3' }],
      ['un nombre négatif', { nonLues: -1 }],
      ['un nombre décimal', { nonLues: 1.5 }],
      ['un nombre non fini', { nonLues: Number.POSITIVE_INFINITY }],
      ['un champ nul', { nonLues: null }],
    ];
    for (const [cas, corps] of illisibles) {
      it(`refuse ${cas}`, () => {
        expect(() => versNombreNonLues(corps)).toThrowError(ContratNotificationsInvalide);
      });
    }

    it('dit, pour le diagnostic, qu’un corps qui n’est pas un objet n’est pas un compteur', () => {
      for (const corps of [null, 3, [3], 'nonLues']) {
        expect(() => versNombreNonLues(corps)).withContext(String(corps)).toThrowError(ContratNotificationsInvalide, /objet attendu/);
      }
      expect(() => versNombreNonLues({ nonLues: -1 })).toThrowError(ContratNotificationsInvalide, /entier positif ou nul/);
    });
  });
});
