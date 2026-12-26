import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { couleurCalculee } from '../../../../core/theme/testing/contraste';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { Confirmation } from '../../../../shared/confirmation/confirmation';
import { ConfirmationFactice } from '../../../../shared/testing/confirmation-factice';
import { KYC_ADMIN_REPOSITORY } from '../../domain/repositories/utilisateurs.repositories';
import { KycAdminRepositoryFactice } from '../../testing/depots-factices';
import { unCompte, unDossierKyc } from '../../testing/donnees';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { ExamenKycComponent } from './examen-kyc.component';

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

describe('ExamenKycComponent', () => {
  let fixture: ComponentFixture<ExamenKycComponent>;
  let rendu: HTMLElement;
  let depot: KycAdminRepositoryFactice;
  let confirmation: ConfirmationFactice;
  let reference: { close: jasmine.Spy; disableClose: boolean | undefined };
  let revoquer: jasmine.Spy;

  const COMPTE = unCompte({ id: 'p1', nom: 'Awa Koné', email: 'awa@exemple.ci' });
  const DOSSIER = unDossierKyc({ prestataireId: 'p1', statut: 'PENDING', typeDocument: 'PNG', soumisLe: '2026-12-20T10:30:00' });
  const IMAGE = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: 'image/png' });

  const bouton = (classe: string): HTMLButtonElement => rendu.querySelector<HTMLButtonElement>(`.${classe}`)!;
  const cliquer = (classe: string): void => {
    bouton(classe).click();
    fixture.detectChanges();
  };
  const recevoirPiece = (typeMime = 'image/png', contenu: Blob = IMAGE): void => {
    depot.pieceAppels.repondre({ contenu, typeMime });
    fixture.detectChanges();
  };
  const saisirMotif = (motif: string): void => {
    const champ = rendu.querySelector<HTMLTextAreaElement>('textarea')!;
    champ.value = motif;
    champ.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const confirmer = (reponse: boolean): void => {
    confirmation.demandes.repondre(reponse);
    fixture.detectChanges();
  };

  beforeEach(() => {
    depot = new KycAdminRepositoryFactice();
    confirmation = new ConfirmationFactice();
    reference = { close: jasmine.createSpy('close'), disableClose: false };
    revoquer = spyOn(URL, 'revokeObjectURL').and.callThrough();
    TestBed.configureTestingModule({
      imports: [ExamenKycComponent, NoopAnimationsModule],
      providers: [
        { provide: KYC_ADMIN_REPOSITORY, useValue: depot },
        { provide: Confirmation, useValue: confirmation },
        { provide: MatDialogRef, useValue: reference },
        { provide: MAT_DIALOG_DATA, useValue: { compte: COMPTE, dossier: DOSSIER } },
      ],
    });
    fixture = TestBed.createComponent(ExamenKycComponent);
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => appliquerThemeDeTest(false));

  describe('la pièce', () => {
    it('rappelle de qui est la pièce, son format et sa date de soumission', () => {
      expect(lisible(rendu.querySelector('[mat-dialog-title]')?.textContent)).toBe('Pièce d’identité de Awa Koné');
      expect(lisible(rendu.querySelector('.ek__meta')?.textContent)).toBe('Image PNG · soumise le 20/12/2026 à 10:30 · awa@exemple.ci');
      expect(lisible(rendu.querySelector('.ek__rappel')?.textContent)).toBe('Vérifiez que le nom de la pièce correspond au compte : Awa Koné.');
    });

    it('la lit une seule fois à l’ouverture (lecture journalisée) et annonce le chargement', () => {
      expect(depot.pieceAppels.nombre).toBe(1);
      expect(depot.pieceAppels.parametres()).toEqual(['p1']);
      expect(lisible(rendu.querySelector('[role="status"]')?.textContent)).toBe('Chargement de la pièce…');
    });

    it('affiche une image dans la page, depuis une adresse locale, avec un texte de remplacement', () => {
      recevoirPiece('image/png');
      const image = rendu.querySelector<HTMLImageElement>('img.ek__image')!;
      expect(image.src).toMatch(/^blob:/);
      expect(image.alt).toBe('Pièce d’identité de Awa Koné');
      const lien = rendu.querySelector<HTMLAnchorElement>('a.ek__ouvrir')!;
      expect(lien.href).toBe(image.src);
      expect(lien.target).toBe('_blank');
      expect(lien.rel).toBe('noopener');
    });

    it('n’affiche pas un PDF dans la page : il s’ouvre à part, dans la visionneuse du navigateur', async () => {
      recevoirPiece('application/pdf', new Blob(['%PDF-1.7'], { type: 'application/pdf' }));
      expect(rendu.querySelector('img')).toBeNull();
      expect(rendu.querySelector('iframe, embed, object')).toBeNull();
      const lien = rendu.querySelector<HTMLAnchorElement>('a.ek__ouvrir-pdf')!;
      expect(lisible(lien.textContent)).toBe('Ouvrir la pièce');
      expect(lien.href).toMatch(/^blob:/);
      expect(lien.target).toBe('_blank');
      const contenu = await (await fetch(lien.href)).blob();
      expect(contenu.type).toBe('application/pdf');
    });

    it('ne montre jamais un format inattendu (SVG, HTML…), sans même lui donner d’adresse, et ne permet alors que le refus', async () => {
      const creer = spyOn(URL, 'createObjectURL').and.callThrough();
      recevoirPiece('text/html', new Blob(['<script>alert(1)</script>'], { type: 'text/html' }));
      expect(creer).not.toHaveBeenCalled();
      expect(rendu.querySelector('img, a.ek__ouvrir, a.ek__ouvrir-pdf, iframe')).toBeNull();
      expect(lisible(rendu.querySelector('.ek__non-pris')?.textContent)).toContain('n’est pas montrée');
      expect(bouton('ek__valider').disabled).toBeTrue();
      expect(bouton('ek__refuser').disabled).toBeFalse();
    });

    it('en cas d’échec, montre le message du serveur et permet de réessayer', () => {
      depot.pieceAppels.echouer(new HttpErrorResponse({
        status: 404, error: { status: 404, message: "Aucune pièce d'identité soumise par cet utilisateur" },
      }));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('.ek__erreur-piece p')?.textContent)).toBe("Aucune pièce d'identité soumise par cet utilisateur");
      expect(bouton('ek__valider').disabled).toBeTrue();
      expect(bouton('ek__refuser').disabled).toBeTrue();
      cliquer('ek__reessayer');
      expect(depot.pieceAppels.nombre).toBe(2);
    });

    it('oublie l’adresse locale de la pièce à la fermeture', () => {
      recevoirPiece();
      const url = rendu.querySelector<HTMLImageElement>('img')!.src;
      fixture.destroy();
      expect(revoquer).toHaveBeenCalledWith(url);
    });
  });

  describe('la décision', () => {
    it('n’est possible qu’une fois la pièce affichée', () => {
      expect(bouton('ek__valider').disabled).toBeTrue();
      expect(bouton('ek__refuser').disabled).toBeTrue();
      recevoirPiece();
      expect(bouton('ek__valider').disabled).toBeFalse();
      expect(bouton('ek__refuser').disabled).toBeFalse();
    });

    it('valide après confirmation, puis rend le dossier enregistré', () => {
      recevoirPiece();
      cliquer('ek__valider');
      expect(confirmation.demandes.parametres()[0].titre).toBe('Valider la pièce d’identité de Awa Koné ?');
      expect(depot.deciderAppels.nombre).toBe(0);
      confirmer(true);
      expect(depot.deciderAppels.parametres()).toEqual(['p1', { statut: 'APPROVED' }]);
      expect(reference.disableClose).toBeTrue();
      expect(bouton('ek__valider').disabled).toBeTrue();
      const enregistre = unDossierKyc({ prestataireId: 'p1', statut: 'APPROVED', decideLe: '2026-12-26T09:00:00' });
      depot.deciderAppels.repondre(enregistre);
      expect(reference.close).toHaveBeenCalledWith({ statut: 'decide', dossier: enregistre });
      expect(reference.disableClose).toBeFalse();
    });

    it('n’envoie rien si la confirmation est refusée', () => {
      recevoirPiece();
      cliquer('ek__valider');
      confirmer(false);
      expect(depot.deciderAppels.nombre).toBe(0);
      expect(bouton('ek__valider').disabled).toBeFalse();
    });

    it('exige un motif pour refuser, et le place sous le curseur', () => {
      recevoirPiece();
      cliquer('ek__refuser');
      const champ = rendu.querySelector<HTMLTextAreaElement>('textarea')!;
      expect(document.activeElement).toBe(champ);
      expect(lisible(rendu.querySelector('mat-label')?.textContent)).toBe('Motif du refus (transmis au prestataire)');
      cliquer('ek__confirmer-refus');
      expect(confirmation.demandes.nombre).toBe(0);
      expect(lisible(rendu.querySelector('mat-error')?.textContent)).toBe('Indiquez le motif du refus : il est transmis au prestataire.');
    });

    it('refuse un motif trop long, en comptant les caractères', () => {
      recevoirPiece();
      cliquer('ek__refuser');
      saisirMotif('a'.repeat(401));
      expect(lisible(rendu.querySelector('mat-hint')?.textContent)).toBe('401 / 400');
      cliquer('ek__confirmer-refus');
      expect(confirmation.demandes.nombre).toBe(0);
      expect(lisible(rendu.querySelector('mat-error')?.textContent)).toBe('Le motif ne doit pas dépasser 400 caractères.');
    });

    it('refuse après confirmation, avec le motif nettoyé', () => {
      recevoirPiece();
      cliquer('ek__refuser');
      saisirMotif('  Photo floue  ');
      cliquer('ek__confirmer-refus');
      expect(confirmation.demandes.parametres()[0].message).toBe('Awa Koné est notifié avec ce motif : « Photo floue »');
      confirmer(true);
      expect(depot.deciderAppels.parametres()).toEqual(['p1', { statut: 'REJECTED', motif: 'Photo floue' }]);
    });

    it('permet de revenir au choix sans perdre la pièce', () => {
      recevoirPiece();
      cliquer('ek__refuser');
      cliquer('ek__retour');
      expect(rendu.querySelector('textarea')).toBeNull();
      expect(rendu.querySelector('img')).not.toBeNull();
      expect(depot.pieceAppels.nombre).toBe(1);
    });

    it('montre un refus du serveur dans la boîte et garde la saisie', () => {
      recevoirPiece();
      cliquer('ek__refuser');
      saisirMotif('Photo floue');
      cliquer('ek__confirmer-refus');
      confirmer(true);
      depot.deciderAppels.echouer(new HttpErrorResponse({ status: 400, error: { message: 'Le motif est invalide' } }));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('.ek__erreur')?.textContent)).toBe('Le motif est invalide');
      expect(rendu.querySelector<HTMLTextAreaElement>('textarea')!.value).toBe('Photo floue');
      expect(reference.close).not.toHaveBeenCalled();
      expect(reference.disableClose).toBeFalse();
    });

    it('n’expose jamais le message d’une erreur serveur (5xx)', () => {
      recevoirPiece();
      cliquer('ek__valider');
      confirmer(true);
      depot.deciderAppels.echouer(new HttpErrorResponse({ status: 500, error: { message: 'NullPointerException at …' } }));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('.ek__erreur')?.textContent)).toBe('La décision n’a pas été enregistrée. Réessayez.');
    });

    it('rend la main à la page si le dossier a été décidé ailleurs entre-temps (409)', () => {
      recevoirPiece();
      cliquer('ek__valider');
      confirmer(true);
      const message = 'Ce dossier est APPROVED : seul un dossier en attente (PENDING) peut être validé ou refusé';
      depot.deciderAppels.echouer(new HttpErrorResponse({ status: 409, error: { status: 409, message } }));
      expect(reference.close).toHaveBeenCalledWith({ statut: 'perime', message });
    });
  });

  for (const sombre of [false, true]) {
    it(`garde le motif en erreur lisible (AA, rouge de danger et non « warn » de Material) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      recevoirPiece();
      cliquer('ek__refuser');
      cliquer('ek__confirmer-refus');
      // Deux états : champ focalisé (le curseur y est resté) puis quitté (focus sur le bouton, comme après un vrai clic).
      for (const etat of ['focalisé', 'quitté']) {
        if (etat === 'quitté') {
          bouton('ek__confirmer-refus').focus();
          fixture.detectChanges();
        }
        expect(document.activeElement === rendu.querySelector('textarea')).toBe(etat === 'focalisé');
        for (const selecteur of ['mat-label', 'mat-error']) {
          const element = rendu.querySelector<HTMLElement>(selecteur)!;
          element.style.transition = 'none';
          expect(couleurCalculee(getComputedStyle(element).color)).withContext(`${etat} ${selecteur}`)
            .toEqual(couleurCalculee('var(--k-danger-strong)'));
          const ratio = contrasteDe(element);
          expect(ratio).withContext(`${etat} ${selecteur} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
        }
      }
    });

    it(`garde ses textes et boutons lisibles (AA) en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      recevoirPiece();
      const selecteurs = ['.ek__titre', '.ek__meta', '.ek__rappel', '.ek__ouvrir', '.ek__fermer .mdc-button__label',
        '.ek__refuser .mdc-button__label', '.ek__valider .mdc-button__label'];
      for (const selecteur of selecteurs) {
        const ratio = contrasteDe(rendu.querySelector<HTMLElement>(selecteur)!);
        expect(ratio).withContext(`${selecteur} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
