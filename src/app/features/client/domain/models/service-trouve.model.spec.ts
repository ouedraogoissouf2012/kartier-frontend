import { unDetailMatching, unServiceTrouve } from '../../testing/donnees';
import {
  RAYONS_KM,
  RAYON_PAR_DEFAUT_KM,
  explicationClassement,
  filtrerParMotCle,
  libelleDistance,
  libelleMetrique,
  libelleScore,
} from './service-trouve.model';

/** Les espaces insécables de la mise en forme française sont ramenés à des espaces pour comparer. */
const lisible = (texte: string): string => texte.replace(/\s/g, ' ');

describe('Recherche de services — règles', () => {
  describe('rayons', () => {
    it('propose des rayons croissants, dont le rayon par défaut du backend (5 km)', () => {
      expect(RAYONS_KM).toEqual([2, 5, 10, 20]);
      expect(RAYON_PAR_DEFAUT_KM).toBe(5);
    });
  });

  describe('libelleDistance', () => {
    it('affiche les mètres sous 1 km, arrondis à 10 m', () => {
      expect(lisible(libelleDistance(0.854))).toBe('850 m');
      expect(lisible(libelleDistance(0.006))).toBe('10 m');
      expect(lisible(libelleDistance(0))).toBe('0 m');
    });

    it('affiche les kilomètres au dixième, à la française, à partir de 1 km', () => {
      expect(lisible(libelleDistance(1))).toBe('1,0 km');
      expect(lisible(libelleDistance(1.44))).toBe('1,4 km');
      expect(lisible(libelleDistance(12.06))).toBe('12,1 km');
    });

    it('garde la valeur et l’unité sur une même ligne', () => {
      expect(libelleDistance(0.5)).not.toMatch(/ /);
      expect(libelleDistance(3)).not.toMatch(/ /);
    });
  });

  describe('libelleScore', () => {
    it('arrondit le score à l’unité, sur 100', () => {
      expect(lisible(libelleScore(82.4))).toBe('82 / 100');
      expect(lisible(libelleScore(82.5))).toBe('83 / 100');
      expect(lisible(libelleScore(0))).toBe('0 / 100');
    });
  });

  describe('libelleMetrique', () => {
    it('nomme chaque métrique du score de matching', () => {
      expect(libelleMetrique('DISTANCE')).toBe('Proximité');
      expect(libelleMetrique('TRUST_SCORE')).toBe('Trust Score');
      expect(libelleMetrique('DISPONIBILITE')).toBe('Disponibilité');
      expect(libelleMetrique('HISTORIQUE')).toBe('Historique avec vous');
    });

    it('garde lisible une métrique inconnue (ajoutée au backend avant le frontend)', () => {
      expect(libelleMetrique('PRIX')).toBe('PRIX');
    });
  });

  describe('explicationClassement', () => {
    it('explique chaque métrique : le fait mesuré et sa contribution au score, dans l’ordre de la formule', () => {
      const service = unServiceTrouve({ distanceKm: 1.4, detail: unDetailMatching({ rayonKm: 5, trustScore: 78, demandesEnCours: 1, collaborations: 2 }) });
      expect(explicationClassement(service).map((l) => ({ ...l, fait: lisible(l.fait), points: lisible(l.points) }))).toEqual([
        { libelle: 'Proximité', fait: '1,4 km (rayon de 5 km)', points: '25,2 pts sur 35', neutre: false },
        { libelle: 'Trust Score', fait: '78 / 100', points: '19,5 pts sur 25', neutre: false },
        { libelle: 'Disponibilité', fait: '1 demande en cours', points: '10,0 pts sur 20', neutre: false },
        { libelle: 'Historique avec vous', fait: '2 prestations réussies avec vous', points: '13,3 pts sur 20', neutre: false },
      ]);
    });

    it('signale un Trust Score non calculé (valeur neutre) et accorde au singulier', () => {
      const service = unServiceTrouve({
        distanceKm: null,
        detail: unDetailMatching({
          rayonKm: 2.5, trustScore: null, demandesEnCours: 0, collaborations: 1,
          metriques: [
            { code: 'DISTANCE', poids: 35, valeur: 10, statut: 'MESUREE' },
            { code: 'TRUST_SCORE', poids: 25, valeur: 50, statut: 'NEUTRE' },
            { code: 'DISPONIBILITE', poids: 20, valeur: 100, statut: 'MESUREE' },
            { code: 'HISTORIQUE', poids: 20, valeur: 50, statut: 'MESUREE' },
            { code: 'PRIX', poids: 0, valeur: 0, statut: 'MESUREE' },
          ],
        }),
      });
      const lignes = explicationClassement(service).map((l) => `${l.libelle} | ${lisible(l.fait)} | ${lisible(l.points)} | ${l.neutre}`);
      expect(lignes).toEqual([
        'Proximité | rayon de 2,5 km | 3,5 pts sur 35 | false',
        'Trust Score | pas encore calculé : valeur neutre | 12,5 pts sur 25 | true',
        'Disponibilité | aucune demande en cours | 20,0 pts sur 20 | false',
        'Historique avec vous | 1 prestation réussie avec vous | 10,0 pts sur 20 | false',
        'PRIX |  | 0,0 pts sur 0 | false',
      ]);
    });

    it('accorde au pluriel le nombre de demandes en cours, et ne dit rien de plus que le serveur', () => {
      const service = unServiceTrouve({ detail: unDetailMatching({ demandesEnCours: 3, collaborations: 0 }) });
      const faits = explicationClassement(service).map((l) => lisible(l.fait));
      expect(faits[2]).toBe('3 demandes en cours');
      expect(faits[3]).toBe('aucune prestation réussie avec vous');
    });
  });

  describe('filtrerParMotCle', () => {
    const fuite = unServiceTrouve({ id: 's1', titre: 'Réparation de fuites', description: 'Robinets et chasses d’eau', prestataireNom: 'Awa Koné' });
    const prise = unServiceTrouve({ id: 's2', categorie: 'ELECTRICITE', titre: 'Dépannage', description: null, prestataireNom: 'Kouadio Olivier' });
    const repas = unServiceTrouve({ id: 's3', categorie: 'CUISINE', titre: 'Repas de fête', description: 'Attiéké, alloco', prestataireNom: 'Mariam T.' });
    const TOUS = [fuite, prise, repas];

    it('rend tous les résultats, dans l’ordre du serveur, sans mot-clé', () => {
      expect(filtrerParMotCle(TOUS, '')).toEqual(TOUS);
      expect(filtrerParMotCle(TOUS, '   ')).toEqual(TOUS);
    });

    it('cherche dans le titre, la description, le nom du prestataire et la catégorie', () => {
      expect(filtrerParMotCle(TOUS, 'réparation')).toEqual([fuite]);
      expect(filtrerParMotCle(TOUS, 'robinets')).toEqual([fuite]);
      expect(filtrerParMotCle(TOUS, 'kouadio')).toEqual([prise]);
      expect(filtrerParMotCle(TOUS, 'électricité')).toEqual([prise]);
    });

    it('ignore la casse et les accents, dans les deux sens', () => {
      expect(filtrerParMotCle(TOUS, 'REPARATION')).toEqual([fuite]);
      expect(filtrerParMotCle(TOUS, 'attieke')).toEqual([repas]);
      expect(filtrerParMotCle(TOUS, 'Fête')).toEqual([repas]);
    });

    it('exige chaque mot saisi, quel que soit l’ordre', () => {
      expect(filtrerParMotCle(TOUS, 'eau awa')).toEqual([fuite]);
      expect(filtrerParMotCle(TOUS, 'eau mariam')).toEqual([]);
    });

    it('garde l’ordre du serveur parmi les résultats retenus', () => {
      const a = unServiceTrouve({ id: 'a', titre: 'Ménage complet' });
      const b = unServiceTrouve({ id: 'b', titre: 'Ménage rapide' });
      expect(filtrerParMotCle([b, prise, a], 'menage').map((s) => s.id)).toEqual(['b', 'a']);
    });
  });
});
