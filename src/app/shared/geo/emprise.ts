import { Coordonnees } from './coordonnees';

/** Rectangle géographique, en degrés décimaux. */
export interface Emprise {
  readonly sud: number;
  readonly ouest: number;
  readonly nord: number;
  readonly est: number;
}

/** Zone circulaire (quartier du référentiel : centre et rayon). */
export interface ZoneCirculaire {
  readonly centre: Coordonnees;
  readonly rayonKm: number;
}

/** Kilomètres par degré de latitude, sur la sphère de rayon moyen 6 371 km (celle du rattachement côté serveur). */
export const KM_PAR_DEGRE = (6371 * Math.PI) / 180;

/** Plus petit cosinus retenu : au voisinage d'un pôle, une longitude n'a plus de largeur mesurable. */
const COSINUS_MIN = 1e-6;

/**
 * Plus petite emprise qui contient toutes les zones, rayons compris (pour cadrer la carte sur le référentiel) ;
 * `null` sans zone. Approximation locale (un degré de longitude vaut `cos(latitude)` degré de latitude), exacte à
 * l'échelle d'une ville.
 */
export function empriseDeZones(zones: readonly ZoneCirculaire[]): Emprise | null {
  if (zones.length === 0) {
    return null;
  }
  let sud = Infinity;
  let ouest = Infinity;
  let nord = -Infinity;
  let est = -Infinity;
  for (const { centre, rayonKm } of zones) {
    const dLatitude = rayonKm / KM_PAR_DEGRE;
    const cosinus = Math.max(Math.cos((centre.latitude * Math.PI) / 180), COSINUS_MIN);
    const dLongitude = dLatitude / cosinus;
    sud = Math.min(sud, centre.latitude - dLatitude);
    nord = Math.max(nord, centre.latitude + dLatitude);
    ouest = Math.min(ouest, centre.longitude - dLongitude);
    est = Math.max(est, centre.longitude + dLongitude);
  }
  return { sud: Math.max(sud, -90), ouest, nord: Math.min(nord, 90), est };
}
