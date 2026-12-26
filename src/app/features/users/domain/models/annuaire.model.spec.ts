import { EN_CHARGEMENT, etatErreur, etatPret } from '../../../../shared/etat/etat-chargement';
import { unCompte, unDossierKyc } from '../../testing/donnees';
import {
  TAILLE_PAGE,
  VUES_ANNUAIRE,
  compterParVue,
  correspondRecherche,
  dansVue,
  indexerDossiers,
  kycDe,
  libelleVue,
  paginer,
  selectionner,
} from './annuaire.model';
import { Compte } from './compte.model';

describe('Annuaire des comptes (administration)', () => {
  const awa = unCompte({ id: 'p1', nom: 'Awa Koné', email: 'awa@exemple.ci', role: 'PRESTATAIRE', createdAt: '2026-12-10T09:00:00' });
  const yao = unCompte({ id: 'p2', nom: 'Yao Brou', email: 'yao@exemple.ci', role: 'PRESTATAIRE', actif: false, createdAt: '2026-12-12T09:00:00' });
  const koffi = unCompte({
    id: 'c1', nom: 'Koffi Aka', email: 'koffi@exemple.ci', telephone: '+225 07 00 00 00 01', role: 'CLIENT', createdAt: '2026-12-11T09:00:00',
  });
  const eve = unCompte({ id: 'a1', nom: 'Ève Diallo', email: 'eve@kartier.ci', role: 'ADMIN', createdAt: '2026-01-01T08:00:00' });
  const TOUS: readonly Compte[] = [awa, yao, koffi, eve];

  const dossiers = indexerDossiers([
    // Ordre de soumission (p1 puis p2) opposé à l'ordre d'inscription (p2 puis p1) : les deux tris se distinguent.
    unDossierKyc({ prestataireId: 'p1', statut: 'PENDING', soumisLe: '2026-12-18T10:00:00' }),
    unDossierKyc({ prestataireId: 'p2', statut: 'PENDING', soumisLe: '2026-12-20T10:00:00' }),
  ]);

  it('propose les vues dans cet ordre, avec leurs libellés', () => {
    expect(VUES_ANNUAIRE.map(libelleVue)).toEqual([
      'Tous', 'Pièces à examiner', 'Prestataires', 'Clients', 'Administrateurs', 'Désactivés',
    ]);
  });

  describe('vues', () => {
    it('range chaque compte selon son rôle et son activation', () => {
      expect(dansVue(awa, 'TOUS', null)).toBeTrue();
      expect(dansVue(awa, 'PRESTATAIRES', null)).toBeTrue();
      expect(dansVue(koffi, 'PRESTATAIRES', null)).toBeFalse();
      expect(dansVue(koffi, 'CLIENTS', null)).toBeTrue();
      expect(dansVue(eve, 'ADMINISTRATEURS', null)).toBeTrue();
      expect(dansVue(awa, 'ADMINISTRATEURS', null)).toBeFalse();
      expect(dansVue(yao, 'DESACTIVES', null)).toBeTrue();
      expect(dansVue(awa, 'DESACTIVES', null)).toBeFalse();
    });

    it("« pièces à examiner » = prestataires dont la pièce est en attente, et rien tant que les dossiers sont inconnus", () => {
      const avecValidee = indexerDossiers([unDossierKyc({ prestataireId: 'p1', statut: 'APPROVED' })]);
      expect(dansVue(awa, 'A_EXAMINER', dossiers)).toBeTrue();
      expect(dansVue(awa, 'A_EXAMINER', avecValidee)).toBeFalse();
      expect(dansVue(awa, 'A_EXAMINER', indexerDossiers([]))).toBeFalse();
      expect(dansVue(awa, 'A_EXAMINER', null)).toBeFalse();
    });

    it("ignore un dossier en attente rattaché à un compte qui n'est plus prestataire", () => {
      const ancien = unCompte({ id: 'p1', role: 'CLIENT' });
      expect(dansVue(ancien, 'A_EXAMINER', dossiers)).toBeFalse();
    });

    it('compte les comptes de chaque vue ; le nombre de pièces à examiner reste inconnu sans les dossiers', () => {
      expect(compterParVue(TOUS, dossiers)).toEqual({
        TOUS: 4, A_EXAMINER: 2, PRESTATAIRES: 2, CLIENTS: 1, ADMINISTRATEURS: 1, DESACTIVES: 1,
      });
      expect(compterParVue(TOUS, null).A_EXAMINER).toBeNull();
      expect(compterParVue([], dossiers)).toEqual({
        TOUS: 0, A_EXAMINER: 0, PRESTATAIRES: 0, CLIENTS: 0, ADMINISTRATEURS: 0, DESACTIVES: 0,
      });
    });
  });

  describe('recherche', () => {
    it('trouve un compte par son nom ou son courriel, sans tenir compte de la casse ni des accents', () => {
      expect(correspondRecherche(eve, 'eve')).toBeTrue();
      expect(correspondRecherche(eve, 'DIALLO')).toBeTrue();
      expect(correspondRecherche(awa, 'kone')).toBeTrue();
      expect(correspondRecherche(awa, 'kartier.ci')).toBeFalse();
      expect(correspondRecherche(eve, 'kartier.ci')).toBeTrue();
    });

    it('exige que chaque mot apparaisse', () => {
      expect(correspondRecherche(awa, 'awa koné')).toBeTrue();
      expect(correspondRecherche(awa, 'awa brou')).toBeFalse();
    });

    it('trouve un téléphone saisi avec ou sans espaces ni indicatif', () => {
      expect(correspondRecherche(koffi, '0700000001')).toBeTrue();
      expect(correspondRecherche(koffi, '07 00 00 00 01')).toBeTrue();
      expect(correspondRecherche(koffi, '+225-07')).toBeTrue();
      expect(correspondRecherche(koffi, '0799')).toBeFalse();
      expect(correspondRecherche(awa, '0700')).toBeFalse();
    });

    it('un mot sans chiffre ne se cherche pas dans le téléphone (il trouverait tout)', () => {
      expect(correspondRecherche(awa, '()')).toBeFalse();
      expect(correspondRecherche(koffi, '-.')).toBeFalse();
    });

    it('une recherche vide ou blanche garde tout', () => {
      expect(correspondRecherche(awa, '')).toBeTrue();
      expect(correspondRecherche(awa, '   ')).toBeTrue();
    });
  });

  describe('sélection', () => {
    it('montre les inscriptions les plus récentes en premier, les dates inconnues à la fin', () => {
      const sansDate = unCompte({ id: 'x', nom: 'Zoé', createdAt: null });
      expect(selectionner([eve, sansDate, awa, yao, koffi], { vue: 'TOUS', recherche: '' }, null).map((c) => c.id))
        .toEqual(['p2', 'c1', 'p1', 'a1', 'x']);
    });

    it('départage deux inscriptions simultanées par le nom', () => {
      const b = unCompte({ id: 'b', nom: 'Bamba', createdAt: '2026-12-01T10:00:00' });
      const a = unCompte({ id: 'a', nom: 'Adjoua', createdAt: '2026-12-01T10:00:00' });
      expect(selectionner([b, a], { vue: 'TOUS', recherche: '' }, null).map((c) => c.id)).toEqual(['a', 'b']);
    });

    it("sert la file d'examen comme le serveur : la pièce soumise le plus tôt d'abord", () => {
      expect(selectionner(TOUS, { vue: 'A_EXAMINER', recherche: '' }, dossiers).map((c) => c.id)).toEqual(['p1', 'p2']);
    });

    it('combine la vue et la recherche', () => {
      expect(selectionner(TOUS, { vue: 'PRESTATAIRES', recherche: 'yao' }, null).map((c) => c.id)).toEqual(['p2']);
      expect(selectionner(TOUS, { vue: 'CLIENTS', recherche: 'yao' }, null)).toEqual([]);
    });
  });

  describe('pagination', () => {
    const elements = Array.from({ length: 45 }, (_, i) => i + 1);

    it(`découpe par pages de ${TAILLE_PAGE}`, () => {
      expect(TAILLE_PAGE).toBe(20);
      expect(paginer(elements, 1)).toEqual({ elements: elements.slice(0, 20), numero: 1, nombrePages: 3, premier: 1, dernier: 20, total: 45 });
      expect(paginer(elements, 3)).toEqual({ elements: [41, 42, 43, 44, 45], numero: 3, nombrePages: 3, premier: 41, dernier: 45, total: 45 });
    });

    it('ramène un numéro hors limites sur la première ou la dernière page (liste raccourcie par un filtre)', () => {
      expect(paginer(elements, 9).numero).toBe(3);
      expect(paginer(elements, 0).numero).toBe(1);
      expect(paginer(elements, -2).numero).toBe(1);
    });

    it('une liste vide a une seule page, vide', () => {
      expect(paginer([], 1)).toEqual({ elements: [], numero: 1, nombrePages: 1, premier: 0, dernier: 0, total: 0 });
    });

    it('une page pleine tombe juste', () => {
      expect(paginer(elements.slice(0, 40), 2)).toEqual(
        { elements: elements.slice(20, 40), numero: 2, nombrePages: 2, premier: 21, dernier: 40, total: 40 },
      );
    });
  });

  describe('situation KYC d’une ligne', () => {
    it("ne concerne que les prestataires", () => {
      expect(kycDe(koffi, etatPret(dossiers))).toBeNull();
      expect(kycDe(eve, etatPret(dossiers))).toBeNull();
    });

    it('suit le chargement et l’échec des dossiers', () => {
      expect(kycDe(awa, EN_CHARGEMENT)).toEqual(EN_CHARGEMENT);
      expect(kycDe(awa, etatErreur('Serveur injoignable'))).toEqual(etatErreur('Serveur injoignable'));
    });

    it('donne le dossier du prestataire, ou « non soumis » s’il n’en a pas', () => {
      expect(kycDe(awa, etatPret(dossiers))).toEqual(etatPret(dossiers.get('p1')!));
      const nouveau = unCompte({ id: 'p9', role: 'PRESTATAIRE' });
      expect(kycDe(nouveau, etatPret(dossiers))).toEqual(etatPret({
        prestataireId: 'p9', statut: 'NOT_SUBMITTED', typeDocument: null, soumisLe: null, decideLe: null, motifRefus: null,
      }));
    });
  });
});
