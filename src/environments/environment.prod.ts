import type { FondDeCarte } from '../app/core/config/fond-de-carte';

/**
 * Tuiles OpenStreetMap : sans clé, attribution obligatoire. Leur politique d'usage interdit un usage intensif : elles
 * suffisent au tableau de bord d'administration (quelques utilisateurs), mais un fournisseur de tuiles (auto-hébergé ou
 * commercial, clé fournie au déploiement, jamais commitée) est à choisir avant l'ouverture de la production (#11).
 */
const TUILES_OPENSTREETMAP: FondDeCarte = {
  urlTuiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: { texte: '© contributeurs OpenStreetMap', lien: 'https://www.openstreetmap.org/copyright' },
  zoomMax: 19,
};

export const environment = {
  production: true,
  apiUrl: 'https://api.kartier.app/api/v1',
  wsUrl: 'wss://api.kartier.app/ws',
  /** Fond des cartes (`null` : fond neutre, aucune requête de tuiles). */
  fondDeCarte: TUILES_OPENSTREETMAP as FondDeCarte | null,
};
