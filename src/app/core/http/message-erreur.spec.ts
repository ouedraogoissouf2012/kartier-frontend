import { HttpErrorResponse } from '@angular/common/http';
import { messageErreurHttp, motifDuRefus } from './message-erreur';

describe('messageErreurHttp', () => {
  const DEFAUT = 'Action impossible pour le moment.';

  it("reprend le message d'un refus métier du backend (corps ErrorResponse d'une 4xx)", () => {
    const refus = new HttpErrorResponse({
      status: 409,
      error: { status: 409, message: 'Transition impossible : la demande est déjà annulée', timestamp: '2026-12-25T10:00:00' },
    });
    expect(messageErreurHttp(refus, DEFAUT)).toBe('Transition impossible : la demande est déjà annulée');
  });

  it("n'affiche jamais le message d'une erreur serveur (5xx) : il peut exposer des détails internes", () => {
    const panne = new HttpErrorResponse({ status: 500, error: { status: 500, message: 'could not execute statement' } });
    expect(messageErreurHttp(panne, DEFAUT)).toBe(DEFAUT);
  });

  it('signale un serveur injoignable (statut 0 : réseau coupé, CORS, serveur arrêté)', () => {
    const reseau = new HttpErrorResponse({ status: 0, error: new ProgressEvent('error') });
    expect(messageErreurHttp(reseau, DEFAUT)).toBe('Serveur injoignable. Vérifiez votre connexion puis réessayez.');
  });

  it('se replie sur le message par défaut quand le corps ne porte pas de message exploitable', () => {
    expect(messageErreurHttp(new HttpErrorResponse({ status: 404, error: null }), DEFAUT)).toBe(DEFAUT);
    expect(messageErreurHttp(new HttpErrorResponse({ status: 400, error: { message: '   ' } }), DEFAUT)).toBe(DEFAUT);
    expect(messageErreurHttp(new HttpErrorResponse({ status: 400, error: 'texte brut' }), DEFAUT)).toBe(DEFAUT);
  });

  it("se replie sur le message par défaut pour une erreur qui n'est pas HTTP", () => {
    expect(messageErreurHttp(new Error('boom'), DEFAUT)).toBe(DEFAUT);
    expect(messageErreurHttp(undefined, DEFAUT)).toBe(DEFAUT);
  });
});

describe('motifDuRefus', () => {
  const refus = (status: number, error: unknown): HttpErrorResponse => new HttpErrorResponse({ status, error });

  it('reprend le message d’un refus 4xx, sans ses espaces de bord', () => {
    expect(motifDuRefus(refus(409, { status: 409, message: '  Vous avez déjà évalué cette demande ' }))).toBe('Vous avez déjà évalué cette demande');
    expect(motifDuRefus(refus(400, { message: 'La note est obligatoire' }))).toBe('La note est obligatoire');
    expect(motifDuRefus(refus(499, { message: 'Bord haut' }))).toBe('Bord haut');
  });

  it('ne donne aucun motif hors des refus 4xx, ni pour un corps sans message lisible', () => {
    expect(motifDuRefus(refus(500, { message: 'could not execute statement' }))).toBeNull();
    expect(motifDuRefus(refus(399, { message: 'Redirection' }))).toBeNull();
    expect(motifDuRefus(refus(0, new ProgressEvent('error')))).toBeNull();
    expect(motifDuRefus(refus(409, { message: '   ' }))).toBeNull();
    expect(motifDuRefus(refus(409, { message: 42 }))).toBeNull();
    expect(motifDuRefus(refus(409, 'texte brut'))).toBeNull();
    expect(motifDuRefus(refus(409, null))).toBeNull();
    expect(motifDuRefus(new Error('boom'))).toBeNull();
  });
});
