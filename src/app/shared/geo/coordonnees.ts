/** Point géographique en degrés décimaux (WGS 84), comme l'attend l'API (`lat`, `lon`). */
export interface Coordonnees {
  readonly latitude: number;
  readonly longitude: number;
}

/**
 * Centre d'Abidjan, marché de Kartier (5° 19′ 12″ N, 4° 01′ 36″ O). Point de recherche quand l'utilisateur CHOISIT
 * de chercher sans être localisé : jamais une valeur par défaut silencieuse, l'interface dit toujours qu'il s'agit
 * d'une position approchée.
 */
export const CENTRE_ABIDJAN: Coordonnees = { latitude: 5.32, longitude: -4.0267 };
