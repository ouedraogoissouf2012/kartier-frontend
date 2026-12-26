import type { CategorieService } from '../../../../shared/categories/categorie-service';

// Source unique des codes de catégorie : le catalogue partagé (shared/categories).
export type { CategorieService };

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
