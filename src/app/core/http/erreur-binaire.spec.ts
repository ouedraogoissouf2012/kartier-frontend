import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { firstValueFrom, of, throwError } from 'rxjs';
import { messageErreurHttp } from './message-erreur';
import { relireErreurBinaire } from './erreur-binaire';

/** Une réponse d'erreur à un appel binaire : son corps JSON arrive en Blob. */
function erreurBinaire(corps: string, status = 404): HttpErrorResponse {
  return new HttpErrorResponse({
    error: new Blob([corps], { type: 'application/json' }),
    status,
    statusText: 'Erreur',
    url: 'http://api/fichier',
    headers: new HttpHeaders({ 'X-Trace': 't1' }),
  });
}

async function erreurApres(source: HttpErrorResponse | Error): Promise<unknown> {
  try {
    await firstValueFrom(throwError(() => source).pipe(relireErreurBinaire()));
  } catch (erreur) {
    return erreur;
  }
  throw new Error("l'erreur a été avalée");
}

describe('relireErreurBinaire', () => {
  it('décode le corps JSON du serveur pour que son message (4xx) puisse être montré', async () => {
    const erreur = await erreurApres(erreurBinaire('{"status":404,"message":"Aucune pièce d\'identité soumise par cet utilisateur"}'));

    expect(erreur).toBeInstanceOf(HttpErrorResponse);
    const http = erreur as HttpErrorResponse;
    expect(http.error).toEqual({ status: 404, message: "Aucune pièce d'identité soumise par cet utilisateur" });
    expect(messageErreurHttp(http, 'défaut')).toBe("Aucune pièce d'identité soumise par cet utilisateur");
  });

  it('garde le statut, l’adresse et les en-têtes de l’erreur d’origine', async () => {
    const http = (await erreurApres(erreurBinaire('{"message":"Accès refusé"}', 403))) as HttpErrorResponse;
    expect(http.status).toBe(403);
    expect(http.statusText).toBe('Erreur');
    expect(http.url).toBe('http://api/fichier');
    expect(http.headers.get('X-Trace')).toBe('t1');
  });

  it('remplace un corps illisible par null : le message par défaut s’applique', async () => {
    const http = (await erreurApres(erreurBinaire('<html>Bad gateway</html>', 502))) as HttpErrorResponse;
    expect(http.error).toBeNull();
    expect(messageErreurHttp(http, 'La pièce est indisponible.')).toBe('La pièce est indisponible.');
  });

  it('laisse passer telles quelles les autres erreurs', async () => {
    const reseau = new HttpErrorResponse({ error: new ProgressEvent('error'), status: 0 });
    expect(await erreurApres(reseau)).toBe(reseau);
    const autre = new Error('panne');
    expect(await erreurApres(autre)).toBe(autre);
  });

  it('ne touche pas aux valeurs émises', async () => {
    expect(await firstValueFrom(of('contenu').pipe(relireErreurBinaire()))).toBe('contenu');
  });
});
