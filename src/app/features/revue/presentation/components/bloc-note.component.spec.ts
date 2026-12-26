import { ComponentFixture, TestBed } from '@angular/core/testing';
import { uneNote } from '../../testing/donnees';
import { BlocNoteComponent } from './bloc-note.component';

describe('BlocNoteComponent', () => {
  let fixture: ComponentFixture<BlocNoteComponent>;
  let rendu: HTMLElement;

  const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

  const afficher = (titre: string, note = uneNote()): void => {
    fixture.componentRef.setInput('titre', titre);
    fixture.componentRef.setInput('note', note);
    fixture.detectChanges();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(BlocNoteComponent);
    rendu = fixture.nativeElement;
  });

  it('titre la note, en titre de section qui nomme le bloc', () => {
    afficher('Note de votre prestataire');
    const titre = rendu.querySelector('h4.bn__titre')!;
    expect(lisible(titre.textContent)).toBe('Note de votre prestataire');
    expect(rendu.querySelector('section')!.getAttribute('aria-labelledby')).toBe(titre.id);
  });

  it('écrit la note pour la vue et la dit pour la voix, étoiles décoratives', () => {
    afficher('Votre note', uneNote({ note: 4 }));
    expect(lisible(rendu.querySelector('.bn__valeur')?.textContent)).toBe('4/5 · Bien');
    expect(rendu.querySelector('.bn__valeur')!.getAttribute('aria-hidden')).toBe('true');
    expect(lisible(rendu.querySelector('.bn__masque')?.textContent)).toBe('4 sur 5 : Bien');
    expect(rendu.querySelector('.bn__etoiles')!.getAttribute('aria-hidden')).toBe('true');
    const etoiles = Array.from(rendu.querySelectorAll('.bn__etoile')).map((e) => lisible(e.textContent));
    expect(etoiles).toEqual(['star', 'star', 'star', 'star', 'star_border']);
    expect(rendu.querySelectorAll('.bn__etoile--pleine').length).toBe(4);
  });

  it('remplit les cinq étoiles d’un 5 et une seule d’un 1', () => {
    afficher('Votre note', uneNote({ note: 5 }));
    expect(rendu.querySelectorAll('.bn__etoile--pleine').length).toBe(5);
    afficher('Votre note', uneNote({ note: 1 }));
    expect(rendu.querySelectorAll('.bn__etoile--pleine').length).toBe(1);
    expect(lisible(rendu.querySelector('.bn__valeur')?.textContent)).toBe('1/5 · Très mauvais');
  });

  it('montre le commentaire avec ses sauts de ligne, et rien sans commentaire', () => {
    afficher('Votre note', uneNote({ commentaire: 'Ponctuel.\nTrès propre.' }));
    const commentaire = rendu.querySelector<HTMLElement>('.bn__commentaire')!;
    expect(commentaire.textContent).toBe('Ponctuel.\nTrès propre.');
    expect(getComputedStyle(commentaire).whiteSpace).toBe('pre-line');
    afficher('Votre note', uneNote({ commentaire: null }));
    expect(rendu.querySelector('.bn__commentaire')).toBeNull();
  });

  it('coupe un long mot du commentaire plutôt que de déborder', () => {
    rendu.style.width = '240px';
    afficher('Votre note', uneNote({ commentaire: 'x'.repeat(300) }));
    const commentaire = rendu.querySelector<HTMLElement>('.bn__commentaire')!;
    expect(commentaire.scrollWidth).toBeLessThanOrEqual(commentaire.clientWidth);
  });
});
