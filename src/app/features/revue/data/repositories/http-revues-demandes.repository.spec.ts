import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../../environments/environment';
import { EchecRevue, NatureEchecRevue } from '../../domain/models/echec-revue.model';
import { RevueDemande } from '../../domain/models/revue-demande.model';
import { REVUES_DEMANDES_REPOSITORY } from '../../domain/repositories/revue.repositories';
import { uneSaisie } from '../../testing/donnees';
import { provideDepotRevue } from '../provide-depot-revue';
import { HttpRevuesDemandesRepository } from './http-revues-demandes.repository';

const API = environment.apiUrl;

/** Réponse réelle de `GET /demandes/{id}/review` (`RevueResponse`, backend main). */
const REVUE_API = {
  demandeId: 'd 1', role: 'PRESTATAIRE', statut: 'EN_ATTENTE', echeance: '2026-12-28T14:30:00',
  noteDonnee: { note: 5, commentaire: 'Client ponctuel', soumiseLe: '2026-12-26T09:15:00', reveleeLe: '2026-12-28T14:30:00' },
  noteRecue: null,
};

describe('HttpRevuesDemandesRepository', () => {
  let depot: HttpRevuesDemandesRepository;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    depot = TestBed.inject(HttpRevuesDemandesRepository);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  /** Lance l'appel et renvoie ce qu'il émet (valeur ou échec), une fois la réponse donnée par le test. */
  function suivre<T>(appel: () => import('rxjs').Observable<T>): { valeur?: T; erreur?: unknown } {
    const issue: { valeur?: T; erreur?: unknown } = {};
    appel().subscribe({ next: (v) => (issue.valeur = v), error: (e: unknown) => (issue.erreur = e) });
    return issue;
  }

  it('est lié au port par provideDepotRevue()', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), ...provideDepotRevue()] });
    expect(TestBed.inject(REVUES_DEMANDES_REPOSITORY)).toBe(TestBed.inject(HttpRevuesDemandesRepository));
  });

  describe('consulter', () => {
    it('lit GET /demandes/{id}/review (identifiant encodé) et traduit la revue', () => {
      const issue = suivre(() => depot.consulter('d 1'));
      const requete = http.expectOne(`${API}/demandes/d%201/review`);
      expect(requete.request.method).toBe('GET');
      requete.flush(REVUE_API);
      const revue = issue.valeur as RevueDemande;
      expect(revue.role).toBe('PRESTATAIRE');
      expect(revue.statut).toBe('EN_ATTENTE');
      expect(revue.noteDonnee?.note).toBe(5);
      expect(revue.echeance).toEqual(new Date(2026, 11, 28, 14, 30, 0));
    });

    it('refuse la revue d’une autre demande que celle demandée (échec inconnu)', () => {
      const issue = suivre(() => depot.consulter('d-2'));
      http.expectOne(`${API}/demandes/d-2/review`).flush(REVUE_API);
      expect(issue.valeur).toBeUndefined();
      expectEchec(issue.erreur, 'INCONNUE', null);
    });

    it('refuse une réponse incohérente (échec inconnu), sans rien inventer', () => {
      const issue = suivre(() => depot.consulter('d 1'));
      http.expectOne(`${API}/demandes/d%201/review`).flush({ ...REVUE_API, statut: 'A_NOTER' });
      expectEchec(issue.erreur, 'INCONNUE', null);
    });
  });

  describe('noter', () => {
    it('envoie POST /demandes/{id}/review avec la note et le commentaire, sans désigner personne', () => {
      const issue = suivre(() => depot.noter('d 1', uneSaisie(5, '  Client ponctuel  ')));
      const requete = http.expectOne(`${API}/demandes/d%201/review`);
      expect(requete.request.method).toBe('POST');
      expect(requete.request.body).toEqual({ note: 5, commentaire: 'Client ponctuel' });
      requete.flush(REVUE_API, { status: 201, statusText: 'Created' });
      expect((issue.valeur as RevueDemande).statut).toBe('EN_ATTENTE');
    });

    it('n’envoie pas de commentaire vide', () => {
      suivre(() => depot.noter('d 1', uneSaisie(3, '   ')));
      const requete = http.expectOne(`${API}/demandes/d%201/review`);
      expect(requete.request.body).toEqual({ note: 3 });
      expect('commentaire' in (requete.request.body as object)).toBeFalse();
      requete.flush(REVUE_API, { status: 201, statusText: 'Created' });
    });
  });

  describe('traduction des erreurs (GET comme POST)', () => {
    const corps = (message: unknown): object => ({ status: 0, message, timestamp: '2026-12-26T10:00:00' });

    const cas: { nom: string; statut: number; corps: object | string | null; nature: NatureEchecRevue; motif: string | null }[] = [
      { nom: 'aucune réponse (réseau, serveur arrêté)', statut: 0, corps: null, nature: 'HORS_LIGNE', motif: null },
      { nom: '403 (demande d’autrui)', statut: 403, corps: corps('Vous ne participez pas à cette demande'), nature: 'INACCESSIBLE', motif: null },
      { nom: '404 (demande inconnue)', statut: 404, corps: corps('Demande introuvable'), nature: 'INACCESSIBLE', motif: null },
      {
        nom: '409 : le motif du serveur, rédigé pour l’utilisateur',
        statut: 409, corps: corps('  Vous avez déjà évalué cette demande '), nature: 'CONFLIT', motif: 'Vous avez déjà évalué cette demande',
      },
      { nom: '409 sans message lisible', statut: 409, corps: corps('   '), nature: 'CONFLIT', motif: null },
      { nom: '409 dont le corps n’est pas un ErrorResponse (page d’un relais)', statut: 409, corps: '<html>Conflict</html>', nature: 'CONFLIT', motif: null },
      { nom: '409 dont le message n’est pas un texte', statut: 409, corps: corps(42), nature: 'CONFLIT', motif: null },
      {
        nom: '400 : le motif du serveur',
        statut: 400, corps: corps('Le commentaire ne peut pas dépasser 500 caractères'), nature: 'SAISIE_REFUSEE',
        motif: 'Le commentaire ne peut pas dépasser 500 caractères',
      },
      { nom: '401 (session expirée)', statut: 401, corps: null, nature: 'INCONNUE', motif: null },
      { nom: '410', statut: 410, corps: corps('Supprimé'), nature: 'INCONNUE', motif: null },
      { nom: '500 : jamais le message du serveur', statut: 500, corps: corps('NullPointerException at …'), nature: 'INCONNUE', motif: null },
      { nom: '503', statut: 503, corps: null, nature: 'INCONNUE', motif: null },
    ];

    for (const c of cas) {
      it(`${c.nom} → ${c.nature}`, () => {
        const lecture = suivre(() => depot.consulter('d 1'));
        http.expectOne(`${API}/demandes/d%201/review`).flush(c.corps, { status: c.statut, statusText: 'Refus' });
        expectEchec(lecture.erreur, c.nature, c.motif);

        const note = suivre(() => depot.noter('d 1', uneSaisie()));
        http.expectOne({ method: 'POST', url: `${API}/demandes/d%201/review` }).flush(c.corps, { status: c.statut, statusText: 'Refus' });
        expectEchec(note.erreur, c.nature, c.motif);
      });
    }

    it('une erreur réseau (ProgressEvent, statut 0) est HORS_LIGNE', () => {
      const issue = suivre(() => depot.noter('d 1', uneSaisie()));
      http.expectOne(`${API}/demandes/d%201/review`).error(new ProgressEvent('error'));
      expectEchec(issue.erreur, 'HORS_LIGNE', null);
    });
  });
});

function expectEchec(erreur: unknown, nature: NatureEchecRevue, motif: string | null): void {
  expect(erreur).toBeInstanceOf(EchecRevue);
  expect((erreur as EchecRevue).nature).toBe(nature);
  expect((erreur as EchecRevue).motif).toBe(motif);
}
