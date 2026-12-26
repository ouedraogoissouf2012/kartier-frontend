import { ComponentFixture, TestBed } from '@angular/core/testing';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { PiecePreparee } from '../../domain/models/piece-identite.model';
import { unePiecePreparee } from '../../testing/donnees';
import { ApercuPieceComponent } from './apercu-piece.component';

describe('ApercuPieceComponent', () => {
  let fixture: ComponentFixture<ApercuPieceComponent>;
  let rendu: HTMLElement;
  let creees: string[];
  let revoquees: string[];

  const afficher = (piece: PiecePreparee): void => {
    fixture.componentRef.setInput('piece', piece);
    fixture.detectChanges();
  };
  const texte = (selecteur: string): string => rendu.querySelector(selecteur)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  beforeEach(() => {
    creees = [];
    revoquees = [];
    const creer = URL.createObjectURL.bind(URL);
    spyOn(URL, 'createObjectURL').and.callFake((objet: Blob | MediaSource) => {
      const url = creer(objet);
      creees.push(url);
      return url;
    });
    const revoquer = URL.revokeObjectURL.bind(URL);
    spyOn(URL, 'revokeObjectURL').and.callFake((url: string) => {
      revoquees.push(url);
      revoquer(url);
    });
    fixture = TestBed.createComponent(ApercuPieceComponent);
    rendu = fixture.nativeElement;
  });

  afterEach(() => appliquerThemeDeTest(false));

  it('montre une photo par une adresse locale « blob: » de son contenu, avec un texte de remplacement', () => {
    const piece = unePiecePreparee();
    afficher(piece);
    const image = rendu.querySelector<HTMLImageElement>('img.ap__image')!;
    expect(URL.createObjectURL).toHaveBeenCalledOnceWith(piece.contenu);
    expect(image.getAttribute('src')).toBe(creees[0]);
    expect(creees[0]).toMatch(/^blob:/);
    expect(image.alt).toBe('Aperçu de votre pièce d’identité');
  });

  it('nomme le fichier choisi, donne la taille envoyée et dit que les métadonnées sont retirées', () => {
    afficher(unePiecePreparee({ nomOrigine: 'IMG_0042.jpg', contenu: new Blob([new Uint8Array(250 * 1024)]) }));
    expect(texte('.ap__nom')).toBe('IMG_0042.jpg');
    expect(texte('.ap__detail')).toBe('250 Ko · Photo préparée pour l’envoi : position et autres métadonnées retirées.');
  });

  it('montre un PDF par son nom seulement : jamais d’adresse locale, jamais de rendu dans la page', () => {
    afficher(unePiecePreparee({
      format: 'PDF', nomOrigine: 'scan-cni.pdf', contenu: new Blob([new Uint8Array(1536 * 1024)]), metadonneesRetirees: false,
    }));
    expect(rendu.querySelector('img, iframe, embed, object')).toBeNull();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(texte('.ap__nom')).toBe('scan-cni.pdf');
    expect(texte('.ap__detail')).toBe('1,5 Mo · Document PDF, envoyé tel quel.');
    expect(texte('.ap__pdf mat-icon')).toBe('picture_as_pdf');
  });

  it('révoque l’adresse de la pièce précédente quand elle change, puis la sienne à la destruction', () => {
    afficher(unePiecePreparee());
    afficher(unePiecePreparee({ nomOrigine: 'autre.jpg' }));
    expect(creees.length).toBe(2);
    expect(revoquees).toEqual([creees[0]]);
    fixture.destroy();
    expect(revoquees).toEqual(creees);
  });

  it('révoque l’adresse d’une photo remplacée par un PDF', () => {
    afficher(unePiecePreparee());
    afficher(unePiecePreparee({ format: 'PDF', metadonneesRetirees: false }));
    expect(revoquees).toEqual(creees);
    fixture.destroy();
    expect(revoquees.length).toBe(1);
  });

  it('coupe un nom de fichier très long au lieu de déborder', () => {
    afficher(unePiecePreparee({ nomOrigine: `${'carte-nationale-identite-'.repeat(12)}.jpg` }));
    const nom = rendu.querySelector<HTMLElement>('.ap__nom')!;
    expect(getComputedStyle(nom).overflowWrap).toBe('anywhere');
  });

  for (const sombre of [false, true]) {
    it(`reste lisible (AA) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      for (const piece of [unePiecePreparee(), unePiecePreparee({ format: 'PDF', metadonneesRetirees: false })]) {
        afficher(piece);
        for (const selecteur of ['.ap__nom', '.ap__detail']) {
          const ratio = contrasteDe(rendu.querySelector<HTMLElement>(selecteur)!);
          expect(ratio).withContext(`${piece.format} ${selecteur} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
        }
      }
    });
  }
});
