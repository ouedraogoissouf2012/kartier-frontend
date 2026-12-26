import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { composer, couleurCalculee, couleurCalculeeTexte, ratioContraste } from '../../../../core/theme/testing/contraste';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { DemandeClient } from '../../domain/models/demande-client.model';
import { DEMANDES_CLIENT_REPOSITORY } from '../../domain/repositories/client.repositories';
import { DemandesClientRepositoryFactice } from '../../testing/depots-factices';
import { unServiceTrouve, uneDemandeClient } from '../../testing/donnees';
import { FormulaireDemandeComponent } from './formulaire-demande.component';

describe('FormulaireDemandeComponent', () => {
  let fixture: ComponentFixture<FormulaireDemandeComponent>;
  let rendu: HTMLElement;
  let depot: DemandesClientRepositoryFactice;
  let reference: { close: jasmine.Spy; disableClose: boolean | undefined };

  const SERVICE = unServiceTrouve({ prestataireId: 'p7', prestataireNom: 'Ama Mensah', categorie: 'ELECTRICITE', titre: 'Dépannage électrique' });

  const saisir = (nom: string, valeur: string): void => {
    const champ = rendu.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[formcontrolname="${nom}"]`)!;
    champ.value = valeur;
    champ.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const envoyer = (): void => {
    rendu.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  };
  const boutonEnvoyer = (): HTMLButtonElement => rendu.querySelector<HTMLButtonElement>('.fd__envoyer')!;

  beforeEach(() => {
    depot = new DemandesClientRepositoryFactice();
    reference = { close: jasmine.createSpy('close'), disableClose: false };
    TestBed.configureTestingModule({
      imports: [FormulaireDemandeComponent, NoopAnimationsModule],
      providers: [
        { provide: DEMANDES_CLIENT_REPOSITORY, useValue: depot },
        { provide: MatDialogRef, useValue: reference },
        { provide: MAT_DIALOG_DATA, useValue: { service: SERVICE } },
      ],
    });
    fixture = TestBed.createComponent(FormulaireDemandeComponent);
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('rappelle à qui et pour quel service la demande est faite', () => {
    expect(rendu.querySelector('[mat-dialog-title]')?.textContent).toContain('Demande à Ama Mensah');
    expect(rendu.querySelector('.fd__service')?.textContent).toContain('Électricité');
    expect(rendu.querySelector('.fd__service')?.textContent).toContain('Dépannage électrique');
    expect(rendu.querySelector('.fd__service')?.classList).toContain('k-cat-electricite');
  });

  it('exige un besoin non vide et n’envoie rien sinon', () => {
    saisir('titre', '    ');
    envoyer();
    expect(depot.creerAppels.nombre).toBe(0);
    expect(rendu.querySelector('mat-error')?.textContent).toContain('Décrivez votre besoin');
  });

  it('refuse des textes plus longs que les contraintes du backend', () => {
    saisir('titre', 'a'.repeat(151));
    saisir('description', 'b'.repeat(1001));
    saisir('adresse', 'c'.repeat(256));
    envoyer();
    expect(depot.creerAppels.nombre).toBe(0);
    const messages = Array.from(rendu.querySelectorAll('mat-error')).map((e) => e.textContent!.trim());
    expect(messages).toEqual(['Au plus 150 caractères.', 'Au plus 1000 caractères.', 'Au plus 255 caractères.']);
  });

  it('accepte les longueurs maximales (texte nettoyé)', () => {
    saisir('titre', '  ' + 'a'.repeat(150) + '  ');
    saisir('description', 'b'.repeat(1000));
    saisir('adresse', 'c'.repeat(255));
    envoyer();
    expect(depot.creerAppels.nombre).toBe(1);
  });

  it('envoie le prestataire et la catégorie du service choisi, et les textes nettoyés (vide → null)', () => {
    saisir('titre', '  Prise qui chauffe  ');
    saisir('description', '   ');
    saisir('adresse', ' Yopougon, Selmer ');
    envoyer();
    expect(depot.creerAppels.parametres()).toEqual([
      { prestataireId: 'p7', categorie: 'ELECTRICITE', titre: 'Prise qui chauffe', description: null, adresse: 'Yopougon, Selmer' },
    ]);
  });

  it('bloque le double envoi et la fermeture pendant l’envoi, puis se ferme avec la demande enregistrée', () => {
    saisir('titre', 'Prise qui chauffe');
    envoyer();
    expect(boutonEnvoyer().disabled).toBeTrue();
    expect(rendu.querySelector<HTMLButtonElement>('.fd__annuler')!.disabled).toBeTrue();
    expect(reference.disableClose).toBeTrue();
    envoyer();
    fixture.componentInstance.envoyer();
    expect(depot.creerAppels.nombre).toBe(1);
    const enregistree: DemandeClient = uneDemandeClient({ id: 'd42', titre: 'Prise qui chauffe' });
    depot.creerAppels.repondre(enregistree);
    expect(reference.close).toHaveBeenCalledOnceWith(enregistree);
  });

  it('sur un refus, reste ouverte avec la saisie et le message du serveur, et permet de réessayer', () => {
    saisir('titre', 'Prise qui chauffe');
    envoyer();
    depot.creerAppels.echouer(new HttpErrorResponse({ status: 400, error: { status: 400, message: 'La catégorie est obligatoire' } }));
    fixture.detectChanges();
    expect(reference.close).not.toHaveBeenCalled();
    expect(reference.disableClose).toBeFalse();
    expect(rendu.querySelector('[role="alert"]')?.textContent).toContain('La catégorie est obligatoire');
    expect(rendu.querySelector<HTMLInputElement>('[formcontrolname="titre"]')!.value).toBe('Prise qui chauffe');
    expect(boutonEnvoyer().disabled).toBeFalse();
    envoyer();
    expect(depot.creerAppels.nombre).toBe(2);
    expect(rendu.querySelector('[role="alert"]')).toBeNull();
  });

  it('n’expose jamais le message d’une erreur serveur (5xx)', () => {
    saisir('titre', 'Prise qui chauffe');
    envoyer();
    depot.creerAppels.echouer(new HttpErrorResponse({ status: 500, error: { message: 'NullPointerException at …' } }));
    fixture.detectChanges();
    expect(rendu.querySelector('[role="alert"]')?.textContent).toContain('La demande n’a pas pu être envoyée');
    expect(rendu.querySelector('[role="alert"]')?.textContent).not.toContain('NullPointer');
  });

  for (const sombre of [false, true]) {
    it(`garde le champ focalisé lisible (libellé AA, contour ≥ 3:1) sur la boîte, en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      const libelle = rendu.querySelector<HTMLElement>('mat-form-field .mdc-floating-label')!;
      const contour = rendu.querySelector<HTMLElement>('mat-form-field .mdc-notched-outline__leading')!;
      libelle.style.transition = 'none';
      contour.style.transition = 'none';
      rendu.querySelector<HTMLInputElement>('[formcontrolname="titre"]')!.dispatchEvent(new FocusEvent('focus'));
      fixture.detectChanges();
      expect(rendu.querySelector('mat-form-field')?.classList).toContain('mat-focused');
      expect(getComputedStyle(libelle).color).toBe(couleurCalculeeTexte('var(--k-on-primary-tint-2)'));
      expect(getComputedStyle(contour).borderTopColor).toBe(couleurCalculeeTexte('var(--k-on-primary-tint-2)'));
      const surface = composer(couleurCalculee('var(--mdc-dialog-container-color)'), couleurCalculee('var(--k-canvas)'));
      expect(ratioContraste(couleurCalculee(getComputedStyle(libelle).color), surface)).toBeGreaterThanOrEqual(4.5);
      appliquerThemeDeTest(false);
    });
  }

  it('se ferme sans rien rendre sur « Annuler »', () => {
    rendu.querySelector<HTMLButtonElement>('.fd__annuler')!.click();
    expect(reference.close).toHaveBeenCalledOnceWith();
  });
});
