import type { FondDeCarte } from '../app/core/config/fond-de-carte';

/** Tuiles OpenStreetMap : sans clé, attribution obligatoire, usage léger seulement (voir `core/config/fond-de-carte.ts`). */
const TUILES_OPENSTREETMAP: FondDeCarte = {
  urlTuiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: { texte: '© contributeurs OpenStreetMap', lien: 'https://www.openstreetmap.org/copyright' },
  zoomMax: 19,
};

export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080/api/v1',
  wsUrl: 'ws://localhost:8080/ws',
  /** Fond des cartes (`null` : fond neutre, aucune requête de tuiles). */
  fondDeCarte: TUILES_OPENSTREETMAP as FondDeCarte | null,
};
