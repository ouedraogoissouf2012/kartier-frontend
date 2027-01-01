import { ApplicationRef } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { HORLOGE } from '../../../../core/temps/horloge';
import { couleurCalculee, ratioContraste } from '../../../../core/theme/testing/contraste';
import { contrasteDe, fondEffectif } from '../../../../core/theme/testing/lisibilite';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { EchecRevue } from '../../domain/models/echec-revue.model';
import { REVUES_DEMANDES_REPOSITORY } from '../../domain/repositories/revue.repositories';
import { uneDemandeEvaluee, uneNote, uneRevue } from '../../testing/donnees';
import { RevuesDemandesRepositoryFactice } from '../../testing/revues-demandes-factice';
import { DemandeEvaluee } from '../demande-evaluee';
import { ouvrirRevue } from '../ouvrir-revue';
import { BoiteRevueComponent } from './boite-revue.component';

const MAINTENANT = new Date(2026, 11, 26, 10, 0, 0);
const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

describe('BoiteRevueComponent', () => {
  let fixture: ComponentFixture<BoiteRevueComponent>;
  let rendu: HTMLElement;
  let depot: RevuesDemandesRepositoryFactice;

  const A_NOTER = uneRevue({ demandeId: 'd-1', role: 'CLIENT', statut: 'A_NOTER' });
  const EN_ATTENTE = uneRevue({ demandeId: 'd-1', role: 'CLIENT', statut: 'EN_ATTENTE', noteDonnee: uneNote({ note: 4 }) });

  const monter = (demande: DemandeEvaluee = uneDemandeEvaluee({ id: 'd-1' })): void => {
    TestBed.configureTestingModule({
      imports: [NoopAnimationsModule],
      providers: [
        { provide: REVUES_DEMANDES_REPOSITORY, useValue: depot },
        { provide: MAT_DIALOG_DATA, useValue: { demande } },
        { provide: MatDialogRef, useValue: jasmine.createSpyObj<MatDialogRef<unknown>>('MatDialogRef', ['close']) },
        { provide: HORLOGE, useValue: () => MAINTENANT },
      ],
    });
    fixture = TestBed.createComponent(BoiteRevueComponent);
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  };
  const rafraichir = (): void => fixture.detectChanges();
  const annonce = (): string => lisible(rendu.querySelector('.br__annonce span')?.textContent);
  const envoyer = (note: number): void => {
    rendu.querySelectorAll<HTMLInputElement>('input[type="radio"]')[note - 1].click();
    rafraichir();
    const bouton = rendu.querySelector<HTMLButtonElement>('button.fn__envoyer')!;
    bouton.focus();
    bouton.click();
    rafraichir();
  };

  beforeEach(() => {
    depot = new RevuesDemandesRepositoryFactice();
  });

  describe('ouverture', () => {
    beforeEach(() => monter());

    it('titre la boîte, rappelle la demande, et lit la revue de cette demande', () => {
      expect(lisible(rendu.querySelector('h2')?.textContent)).toBe('Évaluation');
      expect(lisible(rendu.querySelector('.br__demande')?.textContent)).toBe('Peinture du salon');
      expect(depot.consulterAppels.parametres()).toEqual(['d-1']);
      expect(lisible(rendu.querySelector('[role="status"].br__attente')?.textContent)).toBe('Chargement de l’évaluation…');
      expect(rendu.querySelector('app-contenu-revue')).toBeNull();
    });

    it('nomme l’autre partie une fois le rôle du lecteur connu (client : le prestataire)', () => {
      expect(rendu.querySelector('.br__avec')).toBeNull();
      depot.consulterAppels.repondre(A_NOTER);
      rafraichir();
      expect(lisible(rendu.querySelector('.br__avec')?.textContent)).toBe('Prestation avec Awa Koné');
      expect(rendu.querySelector('.br__attente')).toBeNull();
      expect(rendu.querySelector('app-contenu-revue')).not.toBeNull();
    });

    it('a une zone d’annonce vivante dès l’ouverture, vide', () => {
      const zone = rendu.querySelector('.br__annonce')!;
      expect(zone.getAttribute('role')).toBe('status');
      expect(zone.getAttribute('aria-live')).toBe('polite');
      expect(annonce()).toBe('');
      expect(lisible(zone.textContent)).toBe('');
    });

    it('se ferme par « Fermer »', () => {
      const fermer = rendu.querySelector<HTMLButtonElement>('button.br__fermer')!;
      expect(lisible(fermer.textContent)).toBe('Fermer');
      expect(fermer.hasAttribute('mat-dialog-close')).toBeTrue();
    });
  });

  it('côté prestataire, nomme le client', () => {
    monter(uneDemandeEvaluee({ id: 'd-1', clientNom: 'Koffi Yao' }));
    depot.consulterAppels.repondre(uneRevue({ demandeId: 'd-1', role: 'PRESTATAIRE' }));
    rafraichir();
    expect(lisible(rendu.querySelector('.br__avec')?.textContent)).toBe('Prestation avec Koffi Yao');
  });

  it('ne nomme personne si la liste ne connaît pas le nom', () => {
    monter(uneDemandeEvaluee({ id: 'd-1', prestataireNom: null }));
    depot.consulterAppels.repondre(A_NOTER);
    rafraichir();
    expect(rendu.querySelector('.br__avec')).toBeNull();
  });

  describe('échec de lecture', () => {
    beforeEach(() => monter());

    it('serveur injoignable : ce qui s’est passé, et « Réessayer » qui relit', () => {
      depot.consulterAppels.echouer(new EchecRevue('HORS_LIGNE'));
      rafraichir();
      expect(lisible(rendu.querySelector('.br__echec [role="alert"] .br__echec-titre')?.textContent)).toBe('Serveur injoignable');
      expect(lisible(rendu.querySelector('.br__echec [role="alert"] .br__echec-message')?.textContent))
        .toBe('Vérifiez votre connexion, puis réessayez.');
      rendu.querySelector<HTMLButtonElement>('button.br__reessayer')!.click();
      rafraichir();
      expect(depot.consulterAppels.nombre).toBe(2);
      expect(rendu.querySelector('.br__echec')).toBeNull();
      expect(rendu.querySelector('.br__attente')).not.toBeNull();
    });

    it('demande introuvable ou d’autrui (403, 404) : expliqué, sans « Réessayer »', () => {
      depot.consulterAppels.echouer(new EchecRevue('INACCESSIBLE'));
      rafraichir();
      expect(lisible(rendu.querySelector('.br__echec-titre')?.textContent)).toBe('Évaluation indisponible');
      expect(lisible(rendu.querySelector('.br__echec-message')?.textContent)).toBe('Cette demande est introuvable, ou ne vous concerne pas.');
      expect(rendu.querySelector('button.br__reessayer')).toBeNull();
    });

    it('échec inconnu : « Réessayer » proposé', () => {
      depot.consulterAppels.echouer(new EchecRevue('INCONNUE'));
      rafraichir();
      expect(rendu.querySelector('button.br__reessayer')).not.toBeNull();
    });
  });

  describe('note', () => {
    beforeEach(() => {
      monter();
      depot.consulterAppels.repondre(A_NOTER);
      rafraichir();
    });

    it('envoie la note de la demande, puis montre l’attente, annonce l’envoi et met le focus sur le nouvel état', fakeAsync(() => {
      envoyer(4);
      expect(depot.noterAppels.parametres()[0]).toBe('d-1');
      expect(depot.noterAppels.parametres()[1]).toEqual(jasmine.objectContaining({ note: 4, commentaire: null }));
      expect(lisible(rendu.querySelector('button.fn__envoyer')?.textContent)).toBe('Envoi en cours…');

      depot.noterAppels.repondre(EN_ATTENTE);
      rafraichir();
      flush();
      expect(lisible(rendu.querySelector('h3 > span')?.textContent)).toBe('En attente de l’autre partie');
      expect(annonce()).toBe('Votre note est envoyée.');
      expect(rendu.querySelector('.br__bandeau--succes')).not.toBeNull();
      expect(document.activeElement).toBe(rendu.querySelector('h3'));
    }));

    it('refus du serveur (409) : la revue relue est montrée avec le motif du serveur', fakeAsync(() => {
      envoyer(2);
      depot.noterAppels.echouer(new EchecRevue('CONFLIT', 'Le délai d’évaluation de cette demande est écoulé'));
      rafraichir();
      expect(depot.consulterAppels.nombre).toBe(2);
      depot.consulterAppels.repondre(uneRevue({ demandeId: 'd-1', statut: 'CLOSE' }));
      rafraichir();
      flush();
      expect(lisible(rendu.querySelector('h3 > span')?.textContent)).toBe('Évaluation close');
      expect(annonce()).toBe('Le délai d’évaluation de cette demande est écoulé');
      expect(rendu.querySelector('.br__bandeau--attention')).not.toBeNull();
      expect(document.activeElement).toBe(rendu.querySelector('h3'));
    }));

    it('échec d’envoi : annoncé, la saisie reste, le focus reste sur le bouton', fakeAsync(() => {
      envoyer(5);
      depot.noterAppels.echouer(new EchecRevue('HORS_LIGNE'));
      rafraichir();
      flush();
      expect(annonce()).toBe('Serveur injoignable : votre note n’a pas été envoyée. Vérifiez votre connexion, puis réessayez.');
      expect(rendu.querySelector('.br__bandeau--danger')).not.toBeNull();
      expect(rendu.querySelectorAll<HTMLInputElement>('input[type="radio"]')[4].checked).toBeTrue();
      expect(document.activeElement).toBe(rendu.querySelector('button.fn__envoyer'));
    }));

    it('efface l’annonce précédente au nouvel envoi', fakeAsync(() => {
      envoyer(5);
      depot.noterAppels.echouer(new EchecRevue('INCONNUE'));
      rafraichir();
      flush();
      expect(annonce()).not.toBe('');
      rendu.querySelector<HTMLButtonElement>('button.fn__envoyer')!.click();
      rafraichir();
      expect(annonce()).toBe('');
      expect(depot.noterAppels.nombre).toBe(2);
    }));
  });
});

describe('BoiteRevueComponent — dans un vrai MatDialog', () => {
  let depot: RevuesDemandesRepositoryFactice;
  let dialog: MatDialog;

  const surface = (): HTMLElement => document.querySelector<HTMLElement>('.mat-mdc-dialog-surface')!;
  const boite = (): HTMLElement => document.querySelector<HTMLElement>('app-boite-revue')!;
  const rendre = (): void => TestBed.inject(ApplicationRef).tick();

  beforeEach(() => {
    depot = new RevuesDemandesRepositoryFactice();
    TestBed.configureTestingModule({
      imports: [NoopAnimationsModule],
      providers: [
        { provide: REVUES_DEMANDES_REPOSITORY, useValue: depot },
        { provide: HORLOGE, useValue: () => MAINTENANT },
      ],
    });
    dialog = TestBed.inject(MatDialog);
  });

  afterEach(() => {
    dialog.closeAll();
    rendre();
    appliquerThemeDeTest(false);
  });

  const ouvrir = (titre = 'Peinture du salon'): void => {
    ouvrirRevue(dialog, uneDemandeEvaluee({ id: 'd-1', titre }));
    rendre();
  };

  it('s’ouvre sur la demande, titre focalisé, largeur bornée à l’écran', fakeAsync(() => {
    ouvrir();
    flush();
    rendre();
    expect(depot.consulterAppels.parametres()).toEqual(['d-1']);
    expect(document.activeElement).toBe(boite().querySelector('h2'));
    expect(document.querySelector<HTMLElement>('.cdk-overlay-pane')!.style.width).toBe('560px');
  }));

  for (const sombre of [false, true]) {
    const theme = sombre ? 'sombre' : 'clair';

    it(`${theme} : textes AA et étoiles à 3:1 au moins sur la surface de la boîte`, () => {
      appliquerThemeDeTest(sombre);
      ouvrir();
      depot.consulterAppels.repondre(uneRevue({ demandeId: 'd-1', statut: 'A_NOTER' }));
      rendre();
      boite().querySelectorAll<HTMLInputElement>('input[type="radio"]')[2].click();
      rendre();
      const textes = ['h2', '.br__demande', '.br__avec', 'h3 > span', '.cr__ligne > span', '.sn__legende', '.sn__valeur', 'button.br__fermer'];
      for (const selecteur of textes) {
        const element = boite().querySelector<HTMLElement>(selecteur)!;
        expect(element).withContext(selecteur).not.toBeNull();
        expect(contrasteDe(element)).withContext(`${theme} ${selecteur}`).toBeGreaterThanOrEqual(4.5);
      }
      const etoiles = Array.from(boite().querySelectorAll<HTMLElement>('.sn__icone'));
      for (const [rang, etoile] of etoiles.entries()) {
        const ratio = ratioContraste(couleurCalculee(getComputedStyle(etoile).color), fondEffectif(etoile));
        expect(ratio).withContext(`${theme} étoile ${rang + 1}`).toBeGreaterThanOrEqual(3);
      }
      // Pleine et évidée ne se distinguent pas que par la couleur : la forme change.
      expect(etoiles.map((e) => lisible(e.textContent))).toEqual(['star', 'star', 'star', 'star_border', 'star_border']);
      expect(getComputedStyle(surface()).backgroundColor).toBe(sombre ? 'rgb(18, 18, 26)' : 'rgb(255, 255, 255)');
    });

    it(`${theme} : chaque annonce et le commentaire en erreur restent lisibles (AA)`, fakeAsync(() => {
      appliquerThemeDeTest(sombre);
      ouvrir();
      depot.consulterAppels.repondre(uneRevue({ demandeId: 'd-1', statut: 'A_NOTER' }));
      rendre();
      const champ = boite().querySelector<HTMLTextAreaElement>('textarea')!;
      champ.value = 'a'.repeat(501);
      champ.dispatchEvent(new Event('input'));
      rendre();
      for (const selecteur of ['.fn__erreur', '.fn__compteur']) {
        expect(contrasteDe(boite().querySelector<HTMLElement>(selecteur)!)).withContext(`${theme} ${selecteur}`).toBeGreaterThanOrEqual(4.5);
      }
      champ.value = 'Bien';
      champ.dispatchEvent(new Event('input'));
      boite().querySelectorAll<HTMLInputElement>('input[type="radio"]')[3].click();
      rendre();

      // Danger, puis attention (refus relu), puis succès.
      boite().querySelector<HTMLButtonElement>('button.fn__envoyer')!.click();
      rendre();
      depot.noterAppels.echouer(new EchecRevue('INCONNUE'));
      rendre();
      flush();
      expect(contrasteDe(boite().querySelector<HTMLElement>('.br__bandeau--danger span')!)).withContext(`${theme} danger`).toBeGreaterThanOrEqual(4.5);

      boite().querySelector<HTMLButtonElement>('button.fn__envoyer')!.click();
      rendre();
      depot.noterAppels.echouer(new EchecRevue('CONFLIT', 'Vous avez déjà évalué cette demande'));
      depot.consulterAppels.repondre(uneRevue({ demandeId: 'd-1', statut: 'A_NOTER' }));
      rendre();
      flush();
      expect(contrasteDe(boite().querySelector<HTMLElement>('.br__bandeau--attention span')!)).withContext(`${theme} attention`).toBeGreaterThanOrEqual(4.5);

      boite().querySelector<HTMLButtonElement>('button.fn__envoyer')!.click();
      rendre();
      depot.noterAppels.repondre(uneRevue({ demandeId: 'd-1', statut: 'REVELEE', noteDonnee: uneNote({ note: 4 }), noteRecue: uneNote({ note: 3 }) }));
      rendre();
      flush();
      expect(contrasteDe(boite().querySelector<HTMLElement>('.br__bandeau--succes span')!)).withContext(`${theme} succès`).toBeGreaterThanOrEqual(4.5);
      for (const selecteur of ['.bn__titre', '.bn__valeur', '.bn__commentaire']) {
        expect(contrasteDe(boite().querySelector<HTMLElement>(selecteur)!)).withContext(`${theme} ${selecteur}`).toBeGreaterThanOrEqual(4.5);
      }
      for (const etoile of Array.from(boite().querySelectorAll<HTMLElement>('.bn__etoile'))) {
        expect(ratioContraste(couleurCalculee(getComputedStyle(etoile).color), fondEffectif(etoile))).toBeGreaterThanOrEqual(3);
      }
    }));

    it(`${theme} : échec de lecture lisible, « Réessayer » AA`, () => {
      appliquerThemeDeTest(sombre);
      ouvrir();
      depot.consulterAppels.echouer(new EchecRevue('HORS_LIGNE'));
      rendre();
      for (const selecteur of ['.br__echec-titre', '.br__echec-message', 'button.br__reessayer']) {
        expect(contrasteDe(boite().querySelector<HTMLElement>(selecteur)!)).withContext(`${theme} ${selecteur}`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  it('ne déborde pas en largeur, même avec un long titre de demande et un long commentaire', fakeAsync(() => {
    ouvrir('Rénovation-complète-de-la-salle-de-bain-et-de-la-cuisine-avec-remplacement-de-toute-la-plomberie');
    depot.consulterAppels.repondre(uneRevue({
      demandeId: 'd-1', statut: 'REVELEE', noteDonnee: uneNote({ commentaire: 'x'.repeat(400) }), noteRecue: uneNote(),
    }));
    rendre();
    flush();
    const contenu = boite().querySelector<HTMLElement>('mat-dialog-content')!;
    expect(contenu.scrollWidth).toBeLessThanOrEqual(contenu.clientWidth);
    expect(surface().getBoundingClientRect().width).toBeLessThanOrEqual(window.innerWidth - 32 + 0.5);
  }));
});
