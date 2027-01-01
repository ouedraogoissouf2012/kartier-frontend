import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { environment as environmentProduction } from '../../../environments/environment.prod';
import { FOND_DE_CARTE, FondDeCarte, attributionHtml } from './fond-de-carte';

/** Contrôles communs à chaque environnement : tuiles en https, sans clé d'API, attribution obligatoire. */
function verifier(nom: string, fond: FondDeCarte | null): void {
  describe(`Fond de carte — environnement ${nom}`, () => {
    if (fond === null) {
      it('désactivé : la carte s’affiche sur un fond neutre, sans aucune requête de tuiles', () => {
        expect(fond).toBeNull();
      });
      return;
    }

    it('tuiles en https, avec les trois paramètres de tuile', () => {
      expect(fond.urlTuiles.startsWith('https://')).toBeTrue();
      for (const parametre of ['{z}', '{x}', '{y}']) {
        expect(fond.urlTuiles).toContain(parametre);
      }
    });

    it('aucune clé d’API commitée dans l’URL des tuiles', () => {
      expect(fond.urlTuiles).not.toMatch(/[?&](api_?key|key|token|access_token|apikey)=/i);
    });

    it('une attribution, avec un lien https vers les droits du fournisseur', () => {
      expect(fond.attribution.texte.trim()).not.toBe('');
      expect(fond.attribution.lien.startsWith('https://')).toBeTrue();
    });

    it('un zoom maximal raisonnable', () => {
      expect(fond.zoomMax).toBeGreaterThanOrEqual(10);
      expect(fond.zoomMax).toBeLessThanOrEqual(22);
    });
  });
}

verifier('de développement', environment.fondDeCarte);
verifier('de production', environmentProduction.fondDeCarte);

describe('Fond de carte — jeton et attribution', () => {
  it('le jeton lit le fond de carte de l’environnement de l’application', () => {
    expect(TestBed.inject(FOND_DE_CARTE)).toEqual(environment.fondDeCarte);
  });

  it('les tuiles OpenStreetMap portent la mention exigée par la licence ODbL', () => {
    expect(environment.fondDeCarte?.attribution).toEqual({
      texte: '© contributeurs OpenStreetMap',
      lien: 'https://www.openstreetmap.org/copyright',
    });
  });

  it('écrit l’attribution en HTML échappé, lien ouvert dans un nouvel onglet sans accès à la page', () => {
    const fond: FondDeCarte = {
      urlTuiles: 'https://tuiles.example/{z}/{x}/{y}.png',
      attribution: { texte: '© Tuiles <b>&</b> "cie"', lien: 'https://tuiles.example/droits?a=1&b="2"' },
      zoomMax: 19,
    };
    expect(attributionHtml(fond)).toBe(
      '<a href="https://tuiles.example/droits?a=1&amp;b=&quot;2&quot;" target="_blank" rel="noopener noreferrer">' +
        '© Tuiles &lt;b&gt;&amp;&lt;/b&gt; &quot;cie&quot;</a>',
    );
  });
});
