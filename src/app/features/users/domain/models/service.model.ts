export type CategorieService =
  | 'PLOMBERIE' | 'ELECTRICITE' | 'JARDINAGE' | 'MENAGE'
  | 'GARDIENNAGE' | 'COURS_PARTICULIERS' | 'DEMENAGEMENT'
  | 'PEINTURE' | 'INFORMATIQUE' | 'CUISINE' | 'BABY_SITTING' | 'AUTRE';

export const CATEGORIE_LABELS: Record<CategorieService, string> = {
  PLOMBERIE: 'Plomberie',
  ELECTRICITE: 'Electricité',
  JARDINAGE: 'Jardinage',
  MENAGE: 'Ménage',
  GARDIENNAGE: 'Gardiennage',
  COURS_PARTICULIERS: 'Cours particuliers',
  DEMENAGEMENT: 'Déménagement',
  PEINTURE: 'Peinture',
  INFORMATIQUE: 'Informatique',
  CUISINE: 'Cuisine',
  BABY_SITTING: 'Baby-sitting',
  AUTRE: 'Autre',
};

export interface ServiceOffert {
  id: string;
  prestataireId: string;
  prestataireNom: string;
  prestatairePhotoUrl?: string;
  categorie: CategorieService;
  titre: string;
  description?: string;
  tarif?: number;
  disponible: boolean;
  distanceKm?: number;
}
