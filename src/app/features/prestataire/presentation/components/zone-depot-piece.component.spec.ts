import { ComponentFixture, TestBed } from '@angular/core/testing';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { ZoneDepotPieceComponent } from './zone-depot-piece.component';

const unFichier = (nom = 'cni.jpg'): File => new File([new Uint8Array([0xff, 0xd8, 0xff])], nom, { type: 'image/jpeg' });

/** Événement de glisser-déposer comme Chrome l'émet, avec des fichiers (ou du texte). */
function glisser(type: string, fichiers: File[], options: { texte?: boolean } = {}): DragEvent {
  const donnees = new DataTransfer();
  fichiers.forEach((f) => donnees.items.add(f));
  if (options.texte) {
    donnees.setData('text/plain', 'du texte');
  }
  return new DragEvent(type, { dataTransfer: donnees, bubbles: true, cancelable: true });
}

describe('ZoneDepotPieceComponent', () => {
  let fixture: ComponentFixture<ZoneDepotPieceComponent>;
  let rendu: HTMLElement;
  let choisis: File[];

  const zone = (): HTMLButtonElement => rendu.querySelector<HTMLButtonElement>('button.zd')!;
  const champ = (): HTMLInputElement => rendu.querySelector<HTMLInputElement>('input[type="file"]')!;

  beforeEach(() => {
    fixture = TestBed.createComponent(ZoneDepotPieceComponent);
    rendu = fixture.nativeElement;
    choisis = [];
    fixture.componentInstance.fichierChoisi.subscribe((f: File) => choisis.push(f));
    fixture.detectChanges();
  });

  afterEach(() => appliquerThemeDeTest(false));

  it('est un vrai bouton (clavier : Tab, Entrée, Espace), nommé par son texte visible et décrit par les formats', () => {
    expect(zone().tagName).toBe('BUTTON');
    expect(zone().type).toBe('button');
    expect(zone().hasAttribute('tabindex')).toBeFalse();
    const textes = (attribut: string): string =>
      (zone().getAttribute(attribut) ?? '').split(' ').map((id) => document.getElementById(id)?.textContent?.trim()).join(' ');
    expect(textes('aria-labelledby')).toBe('Choisir un fichier ou glissez-déposez-le ici');
    expect(textes('aria-describedby')).toBe('Photo JPEG ou PNG, ou PDF de 5 Mo au plus');
    expect(zone().contains(rendu.querySelector('.zd__formats'))).withContext('formats visibles dans la zone').toBeTrue();
  });

  it('donne des identifiants propres à chaque zone de la page', () => {
    const autre = TestBed.createComponent(ZoneDepotPieceComponent);
    autre.detectChanges();
    const ids = (racine: HTMLElement): string | null => racine.querySelector('button.zd')!.getAttribute('aria-labelledby');
    expect(ids(autre.nativeElement)).not.toBe(ids(rendu));
  });

  it('ouvre le sélecteur de fichiers quand on l’active', () => {
    const ouverture = spyOn(champ(), 'click');
    zone().click();
    expect(ouverture).toHaveBeenCalledTimes(1);
  });

  it('cache le champ natif à tous (souris, clavier, lecteur d’écran) : la zone le remplace', () => {
    expect(getComputedStyle(champ()).display).toBe('none');
    expect(champ().accept).toBe('image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf');
    expect(champ().multiple).toBeFalse();
  });

  it('émet le fichier choisi, puis vide le champ pour qu’on puisse rechoisir le même', () => {
    const fichier = unFichier();
    const donnees = new DataTransfer();
    donnees.items.add(fichier);
    champ().files = donnees.files;
    champ().dispatchEvent(new Event('change'));
    expect(choisis.length).toBe(1);
    expect(choisis[0]).toBe(fichier);
    expect(champ().value).toBe('');
  });

  it('n’émet rien quand le sélecteur est fermé sans choix', () => {
    champ().dispatchEvent(new Event('change'));
    expect(choisis).toEqual([]);
  });

  it('accepte un fichier déposé, et le signale pendant le survol', () => {
    const survol = glisser('dragover', [unFichier()]);
    zone().dispatchEvent(survol);
    fixture.detectChanges();
    expect(survol.defaultPrevented).withContext('dépôt autorisé').toBeTrue();
    expect(zone().classList).toContain('zd--survol');

    const fichier = unFichier('recto.png');
    const depot = glisser('drop', [fichier]);
    zone().dispatchEvent(depot);
    fixture.detectChanges();
    expect(depot.defaultPrevented).withContext('le navigateur n’ouvre pas le fichier').toBeTrue();
    expect(choisis.length).toBe(1);
    expect(choisis[0]).toBe(fichier);
    expect(zone().classList).not.toContain('zd--survol');
  });

  it('ne garde que le premier de plusieurs fichiers déposés (une seule pièce par dossier)', () => {
    const premier = unFichier('recto.jpg');
    zone().dispatchEvent(glisser('drop', [premier, unFichier('verso.jpg')]));
    // (Jasmine juge égaux deux File distincts : on compare l'identité et le nom.)
    expect(choisis.map((f) => f.name)).toEqual(['recto.jpg']);
    expect(choisis[0]).toBe(premier);
  });

  it('ignore le survol et le dépôt d’autre chose qu’un fichier (texte sélectionné)', () => {
    const survol = glisser('dragover', [], { texte: true });
    zone().dispatchEvent(survol);
    fixture.detectChanges();
    expect(survol.defaultPrevented).toBeFalse();
    expect(zone().classList).not.toContain('zd--survol');
    zone().dispatchEvent(glisser('drop', [], { texte: true }));
    expect(choisis).toEqual([]);
  });

  it('quitte l’état de survol quand le fichier sort de la zone', () => {
    zone().dispatchEvent(glisser('dragover', [unFichier()]));
    fixture.detectChanges();
    zone().dispatchEvent(glisser('dragleave', [unFichier()]));
    fixture.detectChanges();
    expect(zone().classList).not.toContain('zd--survol');
  });

  it('empêche le navigateur d’ouvrir un fichier lâché à côté de la zone (la page serait quittée)', () => {
    const survol = glisser('dragover', [unFichier()]);
    const depot = glisser('drop', [unFichier()]);
    document.body.dispatchEvent(survol);
    document.body.dispatchEvent(depot);
    expect(survol.defaultPrevented).toBeTrue();
    expect(depot.defaultPrevented).toBeTrue();
    expect(choisis).withContext('hors de la zone : rien n’est choisi').toEqual([]);
    const texte = glisser('drop', [], { texte: true });
    document.body.dispatchEvent(texte);
    expect(texte.defaultPrevented).withContext('un texte reste libre').toBeFalse();
  });

  it('laisse à la zone ce qui se passe en elle : la protection de la page ne touche pas un événement intérieur', () => {
    // (Le `dropEffect` d'un DataTransfer construit en JavaScript n'est pas modifiable dans Chrome : on observe donc
    // l'événement lâché sur le champ, à l'intérieur de la zone mais hors de son bouton.)
    const depot = glisser('drop', [unFichier()]);
    champ().dispatchEvent(depot);
    expect(depot.defaultPrevented).toBeFalse();
    expect(choisis).toEqual([]);
  });

  it('cesse de protéger la page une fois détruite', () => {
    fixture.destroy();
    const depot = glisser('drop', [unFichier()]);
    document.body.dispatchEvent(depot);
    expect(depot.defaultPrevented).toBeFalse();
  });

  it('peut recevoir le focus (la page l’y ramène après un retrait)', () => {
    fixture.componentInstance.focaliser();
    expect(document.activeElement).toBe(zone());
  });

  for (const sombre of [false, true]) {
    it(`reste lisible (AA) en thème ${sombre ? 'sombre' : 'clair'}, au repos comme au survol`, () => {
      appliquerThemeDeTest(sombre);
      for (const survol of [false, true]) {
        if (survol) {
          zone().dispatchEvent(glisser('dragover', [unFichier()]));
          fixture.detectChanges();
        }
        for (const selecteur of ['.zd__action', '.zd__depot', '.zd__formats', '.zd__icone']) {
          const element = rendu.querySelector<HTMLElement>(selecteur)!;
          const ratio = contrasteDe(element);
          expect(ratio).withContext(`${selecteur}${survol ? ' (survol)' : ''} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
        }
      }
    });
  }
});
