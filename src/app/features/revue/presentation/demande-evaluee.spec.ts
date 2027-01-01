import { nomAutrePartie } from './demande-evaluee';
import { uneDemandeEvaluee } from '../testing/donnees';

describe('Demande évaluée', () => {
  it('nomme l’autre partie selon le rôle du lecteur donné par le serveur', () => {
    const demande = uneDemandeEvaluee({ clientNom: 'Koffi Yao', prestataireNom: 'Awa Koné' });
    expect(nomAutrePartie(demande, 'CLIENT')).toBe('Awa Koné');
    expect(nomAutrePartie(demande, 'PRESTATAIRE')).toBe('Koffi Yao');
  });

  it('ne nomme personne quand le nom est absent ou blanc, et retire les espaces de bord', () => {
    expect(nomAutrePartie(uneDemandeEvaluee({ prestataireNom: null }), 'CLIENT')).toBeNull();
    expect(nomAutrePartie(uneDemandeEvaluee({ clientNom: '   ' }), 'PRESTATAIRE')).toBeNull();
    expect(nomAutrePartie(uneDemandeEvaluee({ clientNom: '  Koffi Yao ' }), 'PRESTATAIRE')).toBe('Koffi Yao');
  });
});
