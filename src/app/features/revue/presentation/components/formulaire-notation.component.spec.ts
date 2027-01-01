import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { couleurCalculeeTexte } from '../../../../core/theme/testing/contraste';
import { SaisieRevue } from '../../domain/models/saisie-revue.model';
import { FormulaireNotationComponent } from './formulaire-notation.component';

@Component({
  standalone: true,
  imports: [FormulaireNotationComponent],
  template: `<app-formulaire-notation [envoiEnCours]="envoiEnCours" (envoyer)="envoyees.push($event)"></app-formulaire-notation>`,
})
class HoteComponent {
  envoiEnCours = false;
  readonly envoyees: SaisieRevue[] = [];
}

describe('FormulaireNotationComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let hote: HoteComponent;
  let rendu: HTMLElement;

  const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();
  const radios = (): HTMLInputElement[] => Array.from(rendu.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
  const champ = (): HTMLTextAreaElement => rendu.querySelector<HTMLTextAreaElement>('textarea')!;
  const bouton = (): HTMLButtonElement => rendu.querySelector<HTMLButtonElement>('button.fn__envoyer')!;
  const compteur = (): string => lisible(rendu.querySelector('.fn__compteur')?.textContent);
  const erreurNote = (): string => lisible(rendu.querySelector('.sn__erreur')?.textContent);
  const erreurCommentaire = (): string => lisible(rendu.querySelector('.fn__erreur')?.textContent);

  const choisir = (note: number): void => {
    radios()[note - 1].click();
    fixture.detectChanges();
  };
  const ecrire = (texte: string): void => {
    champ().value = texte;
    champ().dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const envoyer = (): void => {
    bouton().click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [NoopAnimationsModule] });
    fixture = TestBed.createComponent(HoteComponent);
    hote = fixture.componentInstance;
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('propose la note, un commentaire facultatif avec son compteur, et l’envoi', () => {
    expect(radios().length).toBe(5);
    expect(lisible(rendu.querySelector('mat-label')?.textContent)).toBe('Commentaire (facultatif)');
    expect(compteur()).toBe('0/500');
    expect(lisible(bouton().textContent)).toBe('send Envoyer ma note');
    expect(bouton().type).toBe('submit');
  });

  it('envoie la note et le commentaire sans ses espaces de bord', () => {
    choisir(4);
    ecrire('  Travail soigné, merci  ');
    envoyer();
    expect(hote.envoyees.length).toBe(1);
    expect(hote.envoyees[0]).toEqual(jasmine.objectContaining({ note: 4, commentaire: 'Travail soigné, merci' }));
  });

  it('envoie une note sans commentaire', () => {
    choisir(1);
    envoyer();
    expect(hote.envoyees[0]).toEqual(jasmine.objectContaining({ note: 1, commentaire: null }));
  });

  describe('note obligatoire', () => {
    it('sans note : rien n’est envoyé, l’erreur est dite et le focus va sur la première étoile', () => {
      expect(erreurNote()).toBe('');
      envoyer();
      expect(hote.envoyees.length).toBe(0);
      expect(erreurNote()).toBe('Choisissez une note de 1 à 5 étoiles.');
      expect(document.activeElement).toBe(radios()[0]);
    });

    it('l’erreur disparaît dès qu’une note est choisie', () => {
      envoyer();
      choisir(3);
      expect(erreurNote()).toBe('');
      envoyer();
      expect(hote.envoyees.length).toBe(1);
    });

    it('n’affiche pas l’erreur avant une tentative d’envoi', () => {
      radios()[0].dispatchEvent(new FocusEvent('blur'));
      fixture.detectChanges();
      expect(erreurNote()).toBe('');
    });
  });

  describe('commentaire de 500 caractères au plus, jamais tronqué', () => {
    it('compte les caractères envoyés (sans les espaces de bord)', () => {
      ecrire('  abc  ');
      expect(compteur()).toBe('3/500');
      ecrire('a'.repeat(500));
      expect(compteur()).toBe('500/500');
      expect(erreurCommentaire()).toBe('');
    });

    it('au-delà, garde tout le texte, signale l’erreur aussitôt et garde le compteur visible', () => {
      ecrire('a'.repeat(501));
      expect(champ().value.length).toBe(501);
      expect(champ().hasAttribute('maxlength')).toBeFalse();
      expect(compteur()).toBe('501/500');
      expect(erreurCommentaire()).toBe('Votre commentaire dépasse 500 caractères.');
      expect(champ().getAttribute('aria-invalid')).toBe('true');
      const decrit = (champ().getAttribute('aria-describedby') ?? '').split(' ');
      expect(decrit).toContain(rendu.querySelector('.fn__erreur')!.id);
      expect(decrit).toContain(rendu.querySelector('.fn__compteur')!.id);
    });

    it('dit l’erreur et le dépassement dans la couleur de danger du thème', () => {
      ecrire('a'.repeat(501));
      const danger = couleurCalculeeTexte('var(--k-danger-strong)');
      expect(getComputedStyle(rendu.querySelector('.fn__erreur')!).color).toBe(danger);
      expect(getComputedStyle(rendu.querySelector('.fn__compteur')!).color).toBe(danger);
      ecrire('a'.repeat(500));
      expect(getComputedStyle(rendu.querySelector('.fn__compteur')!).color).not.toBe(danger);
    });

    it('refuse l’envoi d’un commentaire trop long et met le focus sur le champ', () => {
      choisir(5);
      ecrire('a'.repeat(501));
      envoyer();
      expect(hote.envoyees.length).toBe(0);
      expect(document.activeElement).toBe(champ());
      ecrire('a'.repeat(500));
      envoyer();
      expect(hote.envoyees.length).toBe(1);
    });

    it('va d’abord à la note quand les deux sont en erreur', () => {
      ecrire('a'.repeat(501));
      envoyer();
      expect(document.activeElement).toBe(radios()[0]);
    });
  });

  describe('pendant l’envoi', () => {
    beforeEach(() => {
      choisir(4);
      ecrire('Bien');
      hote.envoiEnCours = true;
      fixture.detectChanges();
    });

    it('fige la saisie et le dit sur le bouton, qui garde le focus (aria-disabled, pas disabled)', () => {
      expect(radios().every((r) => r.disabled)).toBeTrue();
      expect(champ().readOnly).toBeTrue();
      expect(lisible(bouton().textContent)).toBe('Envoi en cours…');
      expect(bouton().querySelector('mat-spinner')).not.toBeNull();
      expect(bouton().getAttribute('aria-disabled')).toBe('true');
      expect(bouton().disabled).toBeFalse();
    });

    it('n’envoie rien de plus', () => {
      envoyer();
      expect(hote.envoyees.length).toBe(0);
    });

    it('rend la saisie intacte une fois l’envoi terminé', () => {
      hote.envoiEnCours = false;
      fixture.detectChanges();
      expect(radios().every((r) => !r.disabled)).toBeTrue();
      expect(radios()[3].checked).toBeTrue();
      expect(champ().readOnly).toBeFalse();
      expect(champ().value).toBe('Bien');
      expect(bouton().hasAttribute('aria-disabled')).toBeFalse();
      envoyer();
      expect(hote.envoyees[0]).toEqual(jasmine.objectContaining({ note: 4, commentaire: 'Bien' }));
    });
  });
});
