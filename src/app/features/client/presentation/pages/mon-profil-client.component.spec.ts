import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, provideRouter } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatSnackBar } from '@angular/material/snack-bar';
import { couleurCalculeeTexte } from '../../../../core/theme/testing/contraste';
import { AuthRepository } from '../../../auth/data/repositories/auth.repository';
import { ProfilClient } from '../../domain/models/profil-client.model';
import { DEMANDES_CLIENT_REPOSITORY, PROFIL_CLIENT_REPOSITORY } from '../../domain/repositories/client.repositories';
import { DemandesClientRepositoryFactice, ProfilClientRepositoryFactice } from '../../testing/depots-factices';
import { unProfilClient, uneDemandeClient } from '../../testing/donnees';
import { MonProfilClientComponent } from './mon-profil-client.component';

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

describe('MonProfilClientComponent', () => {
  let fixture: ComponentFixture<MonProfilClientComponent>;
  let rendu: HTMLElement;
  let profils: ProfilClientRepositoryFactice;
  let demandes: DemandesClientRepositoryFactice;
  let snackBar: jasmine.SpyObj<MatSnackBar>;
  let auth: jasmine.SpyObj<AuthRepository>;
  let router: Router;

  const PROFIL = unProfilClient();

  const chargerProfil = (profil: ProfilClient = PROFIL): void => {
    profils.monProfilAppels.repondre(profil);
    fixture.detectChanges();
  };
  const saisir = (nom: string, valeur: string): void => {
    const champ = rendu.querySelector<HTMLInputElement>(`input[formcontrolname="${nom}"]`)!;
    champ.value = valeur;
    champ.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const enregistrer = (): void => {
    rendu.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  };
  const boutonEnregistrer = (): HTMLButtonElement => rendu.querySelector<HTMLButtonElement>('.pc__enregistrer')!;

  beforeEach(() => {
    profils = new ProfilClientRepositoryFactice();
    demandes = new DemandesClientRepositoryFactice();
    snackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);
    auth = jasmine.createSpyObj<AuthRepository>('AuthRepository', ['logout']);
    TestBed.configureTestingModule({
      imports: [MonProfilClientComponent, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        { provide: PROFIL_CLIENT_REPOSITORY, useValue: profils },
        { provide: DEMANDES_CLIENT_REPOSITORY, useValue: demandes },
        { provide: AuthRepository, useValue: auth },
      ],
    }).overrideComponent(MonProfilClientComponent, { add: { providers: [{ provide: MatSnackBar, useValue: snackBar }] } });
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    fixture = TestBed.createComponent(MonProfilClientComponent);
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  describe('chargement', () => {
    it('charge le profil (identité du jeton) et l’historique en parallèle, en annonçant l’attente', () => {
      expect(profils.monProfilAppels.nombre).toBe(1);
      expect(demandes.mesDemandesAppels.nombre).toBe(1);
      expect(lisible(rendu.querySelector('[role="status"]')?.textContent)).toContain('Chargement de votre profil');
    });

    it('affiche l’échec du profil et permet de tout recharger', () => {
      profils.monProfilAppels.echouer(new HttpErrorResponse({ status: 500 }));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('[role="alert"]')?.textContent)).toContain('Impossible de charger votre profil');
      rendu.querySelector<HTMLButtonElement>('.pc__reessayer')!.click();
      expect(profils.monProfilAppels.nombre).toBe(2);
      expect(demandes.mesDemandesAppels.nombre).toBe(2);
    });
  });

  describe('profil chargé', () => {
    beforeEach(() => chargerProfil());

    it('présente l’identité : nom (titre de la page), courriel, rôle, initiales sans photo', () => {
      expect(lisible(rendu.querySelector('h1')?.textContent)).toBe('Koffi Aka');
      expect(lisible(rendu.querySelector('.pc__email')?.textContent)).toBe('koffi@exemple.ci');
      expect(lisible(rendu.querySelector('.pc__role')?.textContent)).toBe('Client');
      expect(lisible(rendu.querySelector('app-avatar')?.textContent)).toBe('KA');
      expect(rendu.querySelector('.pc__quartier')).toBeNull();
    });

    it('affiche la note moyenne des avis révélés et leur nombre', () => {
      expect(lisible(rendu.querySelector('.pc__chiffre')?.textContent)).toBe('4,5');
      expect(rendu.querySelector('.pc__etoiles')?.getAttribute('aria-label')).toBe('Note moyenne : 4,5 sur 5');
      const avis = rendu.querySelectorAll('.pc__chiffre-bloc')[1];
      expect(lisible(avis.querySelector('dt')?.textContent)).toBe('Avis reçus');
      expect(lisible(avis.querySelector('dd')?.textContent)).toBe('2');
      expect(rendu.querySelectorAll('app-avis-recus li').length).toBe(2);
    });

    it('sans note : un tiret et « Pas encore de note »', () => {
      fixture.destroy();
      fixture = TestBed.createComponent(MonProfilClientComponent);
      rendu = fixture.nativeElement;
      fixture.detectChanges();
      chargerProfil(unProfilClient({ noteMoyenne: null, nbEvaluations: 0, avis: [], quartierNom: 'Cocody' }));
      expect(lisible(rendu.querySelector('.pc__chiffre')?.textContent)).toBe('—');
      expect(rendu.querySelector('.pc__etoiles')?.getAttribute('aria-label')).toBe('Pas encore de note');
      expect(lisible(rendu.querySelector('.pc__quartier')?.textContent)).toContain('Cocody');
    });

    it('montre l’historique des demandes une fois chargé, indépendamment du profil', () => {
      expect(lisible(rendu.querySelector('#pc-historique ~ [role="status"]')?.textContent)).toContain('Chargement de l’historique');
      demandes.mesDemandesAppels.repondre([
        uneDemandeClient({ id: 'a', statut: 'TERMINEE', updatedAt: '2026-12-10T10:00:00' }),
        uneDemandeClient({ id: 'b', statut: 'OUVERTE' }),
      ]);
      fixture.detectChanges();
      expect(rendu.querySelector('app-historique-demandes')).not.toBeNull();
      expect(rendu.querySelectorAll('app-historique-demandes .hd__demande').length).toBe(1);
    });

    it('un échec de l’historique ne masque pas le profil, et se réessaie seul', () => {
      demandes.mesDemandesAppels.echouer(new HttpErrorResponse({ status: 500 }));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('.pc__bloc-erreur')?.textContent)).toContain('Historique indisponible');
      expect(rendu.querySelector('h1')).not.toBeNull();
      rendu.querySelector<HTMLButtonElement>('.pc__bloc-reessayer')!.click();
      expect(demandes.mesDemandesAppels.nombre).toBe(2);
      expect(profils.monProfilAppels.nombre).toBe(1);
    });

    it('remplit le formulaire avec le profil du serveur, et dit que le courriel ne se modifie pas ici', () => {
      expect(rendu.querySelector<HTMLInputElement>('input[formcontrolname="nom"]')!.value).toBe('Koffi Aka');
      expect(rendu.querySelector<HTMLInputElement>('input[formcontrolname="telephone"]')!.value).toBe('+225 07 00 00 01');
      expect(rendu.querySelector('input[formcontrolname="email"]')).toBeNull();
      expect(lisible(rendu.querySelector('#pc-infos + .pc__texte-section')?.textContent)).toContain('ne se modifie pas ici');
      expect(boutonEnregistrer().disabled).toBeTrue();
    });
  });

  describe('enregistrement', () => {
    beforeEach(() => chargerProfil());

    it('applique les contraintes du backend sur le texte nettoyé (nom 2 à 100, téléphone ≤ 20)', () => {
      saisir('nom', ' A ');
      enregistrer();
      expect(profils.mettreAJourAppels.nombre).toBe(0);
      expect(lisible(rendu.querySelector('mat-error')?.textContent)).toBe('Au moins 2 caractères.');
      saisir('nom', '   ');
      expect(lisible(rendu.querySelector('mat-error')?.textContent)).toBe('Le nom est obligatoire.');
      saisir('nom', 'a'.repeat(101));
      expect(lisible(rendu.querySelector('mat-error')?.textContent)).toBe('Au plus 100 caractères.');
      saisir('nom', 'Koffi Aka');
      saisir('telephone', '0'.repeat(21));
      enregistrer();
      expect(profils.mettreAJourAppels.nombre).toBe(0);
      expect(lisible(rendu.querySelector('mat-error')?.textContent)).toBe('Au plus 20 caractères.');
    });

    it('garde le champ focalisé lisible (couleur AA du thème, pas la primaire brute de Material)', () => {
      const libelle = rendu.querySelector<HTMLElement>('.pc__formulaire mat-form-field .mdc-floating-label')!;
      libelle.style.transition = 'none';
      rendu.querySelector<HTMLInputElement>('input[formcontrolname="nom"]')!.dispatchEvent(new FocusEvent('focus'));
      fixture.detectChanges();
      expect(getComputedStyle(libelle).color).toBe(couleurCalculeeTexte('var(--k-on-primary-tint-2)'));
    });

    it('envoie le nom et le téléphone nettoyés ; un téléphone vidé part en chaîne vide pour être effacé', () => {
      saisir('nom', '  Koffi Aka Junior  ');
      saisir('telephone', '   ');
      enregistrer();
      expect(profils.mettreAJourAppels.parametres()).toEqual([{ nom: 'Koffi Aka Junior', telephone: '' }]);
    });

    it('affiche le profil renvoyé par le serveur, bloque le double envoi, et confirme', () => {
      saisir('nom', 'Koffi Aka Junior');
      enregistrer();
      expect(boutonEnregistrer().disabled).toBeTrue();
      enregistrer();
      expect(profils.mettreAJourAppels.nombre).toBe(1);
      profils.mettreAJourAppels.repondre(unProfilClient({ nom: 'Koffi Aka Junior', telephone: null }));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('h1')?.textContent)).toBe('Koffi Aka Junior');
      expect(rendu.querySelector<HTMLInputElement>('input[formcontrolname="telephone"]')!.value).toBe('');
      expect(boutonEnregistrer().disabled).toBeTrue();
      expect(snackBar.open).toHaveBeenCalledWith('Profil mis à jour', 'OK', jasmine.any(Object));
    });

    it('sur un refus, garde la saisie et montre le message du serveur', () => {
      saisir('nom', 'Koffi Aka Junior');
      enregistrer();
      profils.mettreAJourAppels.echouer(new HttpErrorResponse({ status: 400, error: { message: 'nom : la taille doit être comprise entre 2 et 100' } }));
      fixture.detectChanges();
      expect(snackBar.open).toHaveBeenCalledWith('nom : la taille doit être comprise entre 2 et 100', 'OK', jasmine.any(Object));
      expect(rendu.querySelector<HTMLInputElement>('input[formcontrolname="nom"]')!.value).toBe('Koffi Aka Junior');
      expect(boutonEnregistrer().disabled).toBeFalse();
    });
  });

  it('déconnecte et renvoie à la connexion', () => {
    chargerProfil();
    rendu.querySelector<HTMLButtonElement>('.pc__deconnexion')!.click();
    expect(auth.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login']);
  });
});
