import { TestBed } from '@angular/core/testing';
import { HttpEventType, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../../environments/environment';
import { EchecKyc } from '../../domain/models/echec-kyc.model';
import { PiecePreparee } from '../../domain/models/piece-identite.model';
import {
  EvenementEnvoiPiece,
  PREPARATEUR_PIECE,
  VERIFICATION_IDENTITE_REPOSITORY,
  VerificationIdentiteRepository,
} from '../../domain/repositories/prestataire.repositories';
import { PreparateurPieceNavigateur } from '../services/preparateur-piece-navigateur';
import { provideDepotsPrestataire } from '../provide-depots-prestataire';
import { HttpVerificationIdentiteRepository } from './http-verification-identite.repository';

const API = environment.apiUrl;
const SOUMIS = '2026-12-26T08:19:42.301840';
const DOSSIER_EN_ATTENTE = { statut: 'PENDING', typeDocument: 'JPEG', soumisLe: SOUMIS, decideLe: null, motifRefus: null };

/** Toutes les valeurs d'octet, dont `\r\n` et `-` qui ressemblent à une frontière multipart. */
const OCTETS = Uint8Array.from({ length: 256 }, (_, i) => i);
const unePiece = (champs: Partial<PiecePreparee> = {}): PiecePreparee => ({
  format: 'JPEG',
  contenu: new Blob([OCTETS], { type: 'image/jpeg' }),
  nomOrigine: 'CNI Awa Koné recto.jpeg',
  metadonneesRetirees: true,
  ...champs,
});

describe('HttpVerificationIdentiteRepository', () => {
  let http: HttpTestingController;
  let depot: VerificationIdentiteRepository;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideDepotsPrestataire()],
    });
    http = TestBed.inject(HttpTestingController);
    depot = TestBed.inject(VERIFICATION_IDENTITE_REPOSITORY);
  });

  afterEach(() => http.verify());

  it('est lié, avec le préparateur du navigateur, par la racine de composition de l’espace prestataire', () => {
    expect(depot).toBeInstanceOf(HttpVerificationIdentiteRepository);
    expect(TestBed.inject(PREPARATEUR_PIECE)).toBeInstanceOf(PreparateurPieceNavigateur);
  });

  describe('dossier', () => {
    it('lit le dossier du prestataire connecté sur GET /prestataires/kyc, validé', () => {
      let dossier: unknown;
      depot.monDossier().subscribe((d) => (dossier = d));
      const req = http.expectOne(`${API}/prestataires/kyc`);
      expect(req.request.method).toBe('GET');
      req.flush({ statut: 'NOT_SUBMITTED', typeDocument: null, soumisLe: null, decideLe: null, motifRefus: null });
      expect(dossier).toEqual({ statut: 'NOT_SUBMITTED', typeDocument: null, soumisLe: null, decideLe: null, motifRefus: null });
    });

    it('émet un échec inconnu pour un dossier incohérent, jamais un dossier inventé', () => {
      let echec: unknown;
      depot.monDossier().subscribe({ error: (e) => (echec = e) });
      http.expectOne(`${API}/prestataires/kyc`).flush({ statut: 'REJECTED', typeDocument: 'PDF', soumisLe: SOUMIS });
      expect(echec).toEqual(new EchecKyc('INCONNUE'));
    });

    it('traduit les refus du serveur en échecs du domaine', () => {
      const cas: [number, string, EchecKyc][] = [
        [0, '', new EchecKyc('HORS_LIGNE')],
        [401, '', new EchecKyc('SESSION_EXPIREE')],
        [403, 'Seul un prestataire a un dossier de vérification d’identité', new EchecKyc('ACCES_REFUSE')],
        [500, 'Une erreur interne est survenue', new EchecKyc('INCONNUE')],
      ];
      for (const [status, message, attendu] of cas) {
        let echec: EchecKyc | undefined;
        depot.monDossier().subscribe({ error: (e: EchecKyc) => (echec = e) });
        const req = http.expectOne(`${API}/prestataires/kyc`);
        if (status === 0) {
          req.error(new ProgressEvent('error'));
        } else {
          req.flush({ status, code: 'X', message }, { status, statusText: 'Refus' });
        }
        expect(echec).withContext(String(status)).toEqual(attendu);
        expect(echec?.motif).withContext(String(status)).toBeNull();
      }
    });
  });

  describe('envoi de la pièce', () => {
    const envoyer = (piece = unePiece()): { evenements: EvenementEnvoiPiece[]; echec: () => unknown; req: TestRequest } => {
      const evenements: EvenementEnvoiPiece[] = [];
      let echec: unknown;
      depot.envoyer(piece).subscribe({ next: (e) => evenements.push(e), error: (e) => (echec = e) });
      const req = http.expectOne(`${API}/prestataires/kyc/submit`);
      return { evenements, echec: () => echec, req };
    };

    it('poste un formulaire multipart avec la seule partie « document », sous un nom neutre, octet pour octet', async () => {
      const { req } = envoyer();
      expect(req.request.method).toBe('POST');
      const formulaire = req.request.body as FormData;
      expect(formulaire).toBeInstanceOf(FormData);
      const parties: string[] = [];
      formulaire.forEach((_valeur, nom) => parties.push(nom));
      expect(parties).toEqual(['document']);
      const partie = formulaire.get('document') as File;
      // Le nom du fichier choisi (qui peut porter le nom du prestataire) ne part jamais.
      expect(partie.name).toBe('piece-identite.jpg');
      expect(partie.type).toBe('image/jpeg');
      expect(new Uint8Array(await partie.arrayBuffer())).toEqual(OCTETS);
      req.flush(DOSSIER_EN_ATTENTE);
    });

    it('nomme et type un PDF comme tel', () => {
      const { req } = envoyer(unePiece({ format: 'PDF', contenu: new Blob(['%PDF-1.7']), metadonneesRetirees: false }));
      const partie = (req.request.body as FormData).get('document') as File;
      expect(partie.name).toBe('piece-identite.pdf');
      expect(partie.type).toBe('application/pdf');
      req.flush({ ...DOSSIER_EN_ATTENTE, typeDocument: 'PDF' });
    });

    it('émet la part envoyée, bornée à [0, 1], puis le dossier enregistré, en attente d’examen', () => {
      const { evenements, req } = envoyer();
      req.event({ type: HttpEventType.UploadProgress, loaded: 0, total: 400 });
      req.event({ type: HttpEventType.UploadProgress, loaded: 100, total: 400 });
      req.event({ type: HttpEventType.UploadProgress, loaded: 500, total: 400 });
      req.flush(DOSSIER_EN_ATTENTE);
      expect(evenements).toEqual([
        { type: 'progression', part: 0 },
        { type: 'progression', part: 0.25 },
        { type: 'progression', part: 1 },
        { type: 'enregistree', dossier: { statut: 'PENDING', typeDocument: 'JPEG', soumisLe: SOUMIS, decideLe: null, motifRefus: null } },
      ]);
    });

    it('n’émet pas de progression tant que la taille totale est inconnue', () => {
      const { evenements, req } = envoyer();
      req.event({ type: HttpEventType.UploadProgress, loaded: 100 });
      req.event({ type: HttpEventType.UploadProgress, loaded: 100, total: 0 });
      req.flush(DOSSIER_EN_ATTENTE);
      expect(evenements.map((e) => e.type)).toEqual(['enregistree']);
    });

    it('ne tient jamais pour un envoi une réponse qui n’est pas un dossier en attente', () => {
      for (const corps of [{ statut: 'NOT_SUBMITTED' }, { ...DOSSIER_EN_ATTENTE, statut: 'APPROVED', decideLe: SOUMIS }, { statut: 'PENDING' }]) {
        const { evenements, echec, req } = envoyer();
        req.flush(corps);
        expect(evenements).withContext(JSON.stringify(corps)).toEqual([]);
        expect(echec()).withContext(JSON.stringify(corps)).toEqual(new EchecKyc('INCONNUE'));
      }
    });

    it('construit un formulaire neuf à chaque tentative', () => {
      const envoi = depot.envoyer(unePiece());
      envoi.subscribe({ error: () => undefined });
      envoi.subscribe({ error: () => undefined });
      const [premiere, seconde] = http.match(`${API}/prestataires/kyc/submit`);
      expect(premiere.request.body).not.toBe(seconde.request.body);
      premiere.error(new ProgressEvent('error'));
      seconde.error(new ProgressEvent('error'));
    });

    it('abandonne la requête quand on se désabonne (page quittée)', () => {
      const abonnement = depot.envoyer(unePiece()).subscribe();
      const req = http.expectOne(`${API}/prestataires/kyc/submit`);
      abonnement.unsubscribe();
      expect(req.cancelled).toBeTrue();
    });

    it('traduit chaque refus, avec le motif rédigé pour le prestataire quand il y en a un', () => {
      const cas: [number, string, EchecKyc][] = [
        [400, 'Format non accepté : la pièce d’identité doit être une image JPEG ou PNG, ou un PDF',
          new EchecKyc('PIECE_REFUSEE', 'Format non accepté : la pièce d’identité doit être une image JPEG ou PNG, ou un PDF')],
        [413, 'Le document dépasse la taille maximale de 5 Mo', new EchecKyc('TROP_VOLUMINEUSE', 'Le document dépasse la taille maximale de 5 Mo')],
        [409, 'Votre pièce d’identité est en cours d’examen', new EchecKyc('CONFLIT', 'Votre pièce d’identité est en cours d’examen')],
        [401, 'Jeton expiré', new EchecKyc('SESSION_EXPIREE')],
        [403, 'Seul un prestataire peut soumettre une pièce d’identité', new EchecKyc('ACCES_REFUSE')],
        // Le motif d'un 415 (« attendu multipart/form-data ») ne parle qu'au développeur, celui d'un 5xx jamais repris.
        [415, 'Type de contenu non pris en charge : attendu multipart/form-data', new EchecKyc('INCONNUE')],
        [500, 'Une erreur interne est survenue', new EchecKyc('INCONNUE')],
        [400, '   ', new EchecKyc('PIECE_REFUSEE')],
      ];
      for (const [status, message, attendu] of cas) {
        const { echec, req } = envoyer();
        req.flush({ status, code: 'X', message }, { status, statusText: 'Refus' });
        expect(echec()).withContext(`${status} ${message}`).toEqual(attendu);
        expect((echec() as EchecKyc).motif).withContext(`${status} ${message}`).toBe(attendu.motif);
      }
    });

    it('signale une absence de réponse comme hors ligne', () => {
      const { echec, req } = envoyer();
      req.error(new ProgressEvent('error'));
      expect(echec()).toEqual(new EchecKyc('HORS_LIGNE'));
    });

    it('garde le motif sans ses blancs de bord, et ignore un corps d’erreur qui n’est pas du JSON', () => {
      const premier = envoyer();
      premier.req.flush({ message: '  Le document est vide  ' }, { status: 400, statusText: 'Bad Request' });
      expect((premier.echec() as EchecKyc).motif).toBe('Le document est vide');
      const second = envoyer();
      second.req.flush('<html>413 Request Entity Too Large</html>', { status: 413, statusText: 'Too Large' });
      expect(second.echec()).toEqual(new EchecKyc('TROP_VOLUMINEUSE'));
      expect((second.echec() as EchecKyc).motif).toBeNull();
    });
  });
});
