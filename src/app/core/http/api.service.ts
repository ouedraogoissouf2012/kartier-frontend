import { Injectable } from '@angular/core';
import { HttpClient, HttpEvent, HttpParams, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  get<T>(path: string, params?: HttpParams): Observable<T> {
    return this.http.get<T>(`${this.baseUrl}${path}`, { params });
  }

  /**
   * Fichier binaire (pièce jointe) : le corps en `Blob` et la réponse entière, pour lire le type que le serveur
   * annonce. En cas d'erreur, le corps JSON du serveur arrive lui aussi en `Blob` (voir `relireErreurBinaire`).
   */
  fichier(path: string): Observable<HttpResponse<Blob>> {
    return this.http.get(`${this.baseUrl}${path}`, { observe: 'response', responseType: 'blob' });
  }

  post<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<T>(`${this.baseUrl}${path}`, body);
  }

  /**
   * Formulaire multipart (envoi de fichier) avec ses événements : progression de l'envoi, puis réponse. Aucun en-tête
   * `Content-Type` n'est posé : le navigateur écrit lui-même `multipart/form-data` et sa frontière. Se désabonner
   * abandonne la requête.
   */
  envoyerFormulaire<T>(path: string, formulaire: FormData): Observable<HttpEvent<T>> {
    return this.http.post<T>(`${this.baseUrl}${path}`, formulaire, { observe: 'events', reportProgress: true });
  }

  put<T>(path: string, body: unknown): Observable<T> {
    return this.http.put<T>(`${this.baseUrl}${path}`, body);
  }

  delete<T>(path: string): Observable<T> {
    return this.http.delete<T>(`${this.baseUrl}${path}`);
  }
}
