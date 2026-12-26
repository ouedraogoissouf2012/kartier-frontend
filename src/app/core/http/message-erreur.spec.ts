import { HttpErrorResponse } from '@angular/common/http';
import { messageErreurHttp } from './message-erreur';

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
