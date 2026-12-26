import { Coordonnees } from '../../../../shared/geo/coordonnees';
import { RaisonPositionIndisponible } from '../../../../shared/geo/geolocalisation';

/** D'où vient le point de recherche : la position de l'appareil, ou le centre d'Abidjan choisi par l'utilisateur. */
export type SourcePosition = 'appareil' | 'centre-abidjan';

/**
 * Point de recherche. Jamais de valeur par défaut silencieuse : tant que la position n'est pas connue, aucune
 * recherche n'est faite (l'ancienne page cherchait autour du point 0, 0, dans le golfe de Guinée).
 */
export type EtatPosition =
  | { readonly statut: 'localisation' }
  | { readonly statut: 'indisponible'; readonly raison: RaisonPositionIndisponible }
  | { readonly statut: 'connue'; readonly coordonnees: Coordonnees; readonly source: SourcePosition };

export function libellePosition(etat: EtatPosition): string {
  switch (etat.statut) {
    case 'localisation':
      return 'Localisation en cours…';
    case 'indisponible':
      return 'Position inconnue';
    case 'connue':
      return etat.source === 'appareil' ? 'Autour de vous' : 'Autour du centre d’Abidjan (position approchée)';
  }
}

const MESSAGES_INDISPONIBLE: Readonly<Record<RaisonPositionIndisponible, string>> = {
  refusee: 'Vous n’avez pas autorisé l’accès à votre position. Autorisez-le dans votre navigateur, puis réessayez.',
  indisponible: 'Votre position n’a pas pu être déterminée.',
  delai: 'La localisation a pris trop de temps.',
  'non-supportee': 'Votre navigateur ne permet pas de vous localiser.',
};

export function messagePositionIndisponible(raison: RaisonPositionIndisponible): string {
  return MESSAGES_INDISPONIBLE[raison];
}
