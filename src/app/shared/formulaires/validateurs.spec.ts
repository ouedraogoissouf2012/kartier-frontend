import { FormControl } from '@angular/forms';
import { maxLongueurNettoyee, minLongueurNettoyee, nonVide, urlHttps } from './validateurs';

describe('Validateurs de formulaire', () => {
  describe('nonVide', () => {
    it('refuse une saisie faite seulement d’espaces', () => {
      expect(nonVide(new FormControl('   '))).toEqual({ vide: true });
      expect(nonVide(new FormControl(''))).toEqual({ vide: true });
      expect(nonVide(new FormControl(null))).toEqual({ vide: true });
    });

    it('accepte un texte', () => {
      expect(nonVide(new FormControl(' Awa '))).toBeNull();
    });
  });

  describe('longueurs mesurées sur le texte nettoyé (celui qui est envoyé)', () => {
    it('minLongueurNettoyee ignore les espaces de bord', () => {
      expect(minLongueurNettoyee(3)(new FormControl('  ab  '))).toEqual({ minlength: { requiredLength: 3, actualLength: 2 } });
      expect(minLongueurNettoyee(3)(new FormControl(' abc '))).toBeNull();
    });

    it('minLongueurNettoyee laisse le champ vide à nonVide / required', () => {
      expect(minLongueurNettoyee(3)(new FormControl(''))).toBeNull();
      expect(minLongueurNettoyee(3)(new FormControl('   '))).toBeNull();
    });

    it('maxLongueurNettoyee compte le texte nettoyé', () => {
      expect(maxLongueurNettoyee(5)(new FormControl('  abcde  '))).toBeNull();
      expect(maxLongueurNettoyee(5)(new FormControl('abcdef'))).toEqual({ maxlength: { requiredLength: 5, actualLength: 6 } });
    });
  });

  describe('urlHttps', () => {
    it('accepte une adresse https et un champ vide (photo facultative)', () => {
      expect(urlHttps(new FormControl('https://exemple.ci/photo.jpg'))).toBeNull();
      expect(urlHttps(new FormControl('  '))).toBeNull();
      expect(urlHttps(new FormControl(''))).toBeNull();
    });

    it('refuse http (contenu mixte bloqué sur un site https), les autres schémas et un texte qui n’est pas une adresse', () => {
      expect(urlHttps(new FormControl('http://exemple.ci/photo.jpg'))).toEqual({ urlHttps: true });
      expect(urlHttps(new FormControl('javascript:alert(1)'))).toEqual({ urlHttps: true });
      expect(urlHttps(new FormControl('data:image/png;base64,AAAA'))).toEqual({ urlHttps: true });
      expect(urlHttps(new FormControl('ma photo'))).toEqual({ urlHttps: true });
      expect(urlHttps(new FormControl('https://'))).toEqual({ urlHttps: true });
    });
  });
});
