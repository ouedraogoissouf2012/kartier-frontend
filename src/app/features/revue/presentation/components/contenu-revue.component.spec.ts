import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { RevueDemande } from '../../domain/models/revue-demande.model';
import { SaisieRevue } from '../../domain/models/saisie-revue.model';
import { uneNote, uneRevue } from '../../testing/donnees';
import { ContenuRevueComponent } from './contenu-revue.component';

describe('ContenuRevueComponent', () => {
  let fixture: ComponentFixture<ContenuRevueComponent>;
  let rendu: HTMLElement;

  const MAINTENANT = new Date(2026, 11, 26, 10, 0, 0);
  const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();
  const titre = (): string => lisible(rendu.querySelector('h3.cr__titre > span')?.textContent);
  const textes = (): string[] => Array.from(rendu.querySelectorAll('.cr__texte, .cr__ligne > span')).map((p) => lisible(p.textContent));
  const blocs = (): string[] => Array.from(rendu.querySelectorAll('app-bloc-note h4')).map((h) => lisible(h.textContent));
  const valeurs = (): string[] => Array.from(rendu.querySelectorAll('app-bloc-note .bn__valeur')).map((v) => lisible(v.textContent));

  const afficher = (revue: RevueDemande, envoiEnCours = false): void => {
    fixture.componentRef.setInput('revue', revue);
    fixture.componentRef.setInput('maintenant', MAINTENANT);
    fixture.componentRef.setInput('envoiEnCours', envoiEnCours);
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [NoopAnimationsModule] });
    fixture = TestBed.createComponent(ContenuRevueComponent);
    rendu = fixture.nativeElement;
  });

  describe('à noter', () => {
    it('invite à noter l’autre partie, donne l’échéance et explique la règle du double aveugle', () => {
      afficher(uneRevue({ statut: 'A_NOTER', role: 'CLIENT' }));
      expect(titre()).toBe('Notez votre prestataire');
      expect(textes()).toEqual([
        'À donner avant le 28 décembre à 14:30.',
        'Évaluation en double aveugle : votre prestataire ne verra votre note qu’après avoir donné la sienne, ou à '
          + 'l’échéance ; vous découvrirez la sienne au même moment. Une note envoyée ne peut plus être modifiée.',
      ]);
      expect(rendu.querySelector('app-formulaire-notation')).not.toBeNull();
      expect(rendu.querySelector('app-bloc-note')).toBeNull();
    });

    it('côté prestataire, c’est le client qu’on note', () => {
      afficher(uneRevue({ statut: 'A_NOTER', role: 'PRESTATAIRE' }));
      expect(titre()).toBe('Notez votre client');
      expect(textes()[1]).toContain('votre client ne verra votre note');
    });

    it('écrit l’année d’une échéance qui n’est pas de cette année', () => {
      afficher(uneRevue({ statut: 'A_NOTER', echeance: new Date(2027, 0, 1, 9, 5) }));
      expect(textes()[0]).toBe('À donner avant le 1er janvier 2027 à 09:05.');
    });

    it('transmet la saisie du formulaire, et fige le formulaire pendant un envoi', () => {
      afficher(uneRevue({ statut: 'A_NOTER' }));
      const notes: SaisieRevue[] = [];
      fixture.componentInstance.noter.subscribe((s) => notes.push(s));
      rendu.querySelectorAll<HTMLInputElement>('input[type="radio"]')[4].click();
      rendu.querySelector<HTMLButtonElement>('button.fn__envoyer')!.click();
      expect(notes).toEqual([jasmine.objectContaining({ note: 5, commentaire: null })]);

      afficher(uneRevue({ statut: 'A_NOTER' }), true);
      expect(lisible(rendu.querySelector('button.fn__envoyer')?.textContent)).toBe('Envoi en cours…');
    });
  });

  it('en attente : la note donnée et le moment de la révélation', () => {
    afficher(uneRevue({ statut: 'EN_ATTENTE', role: 'PRESTATAIRE', noteDonnee: uneNote({ note: 5 }) }));
    expect(titre()).toBe('En attente de l’autre partie');
    expect(textes()).toEqual([
      'Votre note est enregistrée. Les deux notes seront révélées dès que votre client aura donné la sienne, ou au plus tard '
        + 'le 28 décembre à 14:30.',
    ]);
    expect(blocs()).toEqual(['Votre note']);
    expect(valeurs()).toEqual(['5/5 · Excellent']);
    expect(rendu.querySelector('app-formulaire-notation')).toBeNull();
  });

  describe('révélée', () => {
    it('la note reçue puis la sienne', () => {
      afficher(uneRevue({ statut: 'REVELEE', noteRecue: uneNote({ note: 2 }), noteDonnee: uneNote({ note: 4 }) }));
      expect(titre()).toBe('Notes révélées');
      expect(blocs()).toEqual(['Note de votre prestataire', 'Votre note']);
      expect(valeurs()).toEqual(['2/5 · Mauvais', '4/5 · Bien']);
      expect(textes()).toEqual([]);
    });

    it('la note reçue seule, et pourquoi la sienne manque', () => {
      afficher(uneRevue({ statut: 'REVELEE', role: 'PRESTATAIRE', noteRecue: uneNote({ note: 3 }) }));
      expect(blocs()).toEqual(['Note de votre client']);
      expect(textes()).toEqual(['Vous n’avez pas donné de note : le délai a pris fin le 28 décembre à 14:30.']);
    });
  });

  describe('close', () => {
    it('avec la note du lecteur, désormais visible de l’autre', () => {
      afficher(uneRevue({ statut: 'CLOSE', noteDonnee: uneNote({ note: 1 }) }));
      expect(titre()).toBe('Évaluation close');
      expect(textes()).toEqual([
        'Le délai a pris fin le 28 décembre à 14:30 sans note de votre prestataire. Votre note lui est désormais visible.',
      ]);
      expect(blocs()).toEqual(['Votre note']);
    });

    it('sans aucune note', () => {
      afficher(uneRevue({ statut: 'CLOSE' }));
      expect(textes()).toEqual(['Le délai a pris fin le 28 décembre à 14:30 sans qu’aucune note ne soit donnée.']);
      expect(blocs()).toEqual([]);
    });
  });

  it('non évaluable : pourquoi', () => {
    afficher(uneRevue({ statut: 'NON_EVALUABLE', echeance: null }));
    expect(titre()).toBe('Évaluation indisponible');
    expect(textes()).toEqual(['Seule une prestation terminée, entre un client et un prestataire, peut être évaluée.']);
    expect(rendu.querySelector('app-formulaire-notation')).toBeNull();
  });

  it('chaque titre d’état peut recevoir le focus sans entrer dans l’ordre de tabulation', () => {
    for (const revue of [
      uneRevue({ statut: 'A_NOTER' }),
      uneRevue({ statut: 'EN_ATTENTE', noteDonnee: uneNote() }),
      uneRevue({ statut: 'REVELEE', noteRecue: uneNote() }),
      uneRevue({ statut: 'CLOSE' }),
      uneRevue({ statut: 'NON_EVALUABLE', echeance: null }),
    ]) {
      afficher(revue);
      expect(rendu.querySelectorAll('h3').length).withContext(revue.statut).toBe(1);
      expect(rendu.querySelector('h3')!.getAttribute('tabindex')).withContext(revue.statut).toBe('-1');
    }
  });
});
