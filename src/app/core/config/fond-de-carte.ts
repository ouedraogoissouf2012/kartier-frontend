import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

/**
 * Fond de carte (tuiles raster) des cartes de l'application, choisi PAR ENVIRONNEMENT (`environments/`), jamais en dur
 * dans un composant. Aucune clé d'API n'est commitée : un fournisseur à clé recevra la sienne au déploiement.
 *
 * `null` : pas de fond de carte. Les zones restent placées à leurs coordonnées, sur un fond neutre, sans aucune requête
 * de tuiles (tests, environnement sans fournisseur).
 *
 * Développement : tuiles standard d'OpenStreetMap, gratuites mais soumises à la politique d'usage de leurs serveurs
 * (https://operations.osmfoundation.org/policies/tiles/) : pas d'usage intensif, attribution obligatoire. Elles
 * conviennent à un tableau de bord d'administration (peu d'utilisateurs) ; un fournisseur de tuiles est à choisir avant
 * la production (dette déclarée dans la PR #11).
 */
export interface FondDeCarte {
  /** Modèle d'URL des tuiles (`{z}`, `{x}`, `{y}`, et `{s}` si le fournisseur a des sous-domaines). */
  readonly urlTuiles: string;
  /** Mention exigée par le fournisseur des tuiles et des données (toujours affichée sur la carte). */
  readonly attribution: { readonly texte: string; readonly lien: string };
  readonly zoomMax: number;
}

export const FOND_DE_CARTE = new InjectionToken<FondDeCarte | null>('FondDeCarte', {
  providedIn: 'root',
  factory: (): FondDeCarte | null => environment.fondDeCarte,
});

/** Attribution en HTML pour Leaflet (qui l'insère telle quelle) : texte et lien échappés, lien ouvert à part. */
export function attributionHtml(fond: FondDeCarte): string {
  const { texte, lien } = fond.attribution;
  return `<a href="${echapper(lien)}" target="_blank" rel="noopener noreferrer">${echapper(texte)}</a>`;
}

function echapper(texte: string): string {
  return texte.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
