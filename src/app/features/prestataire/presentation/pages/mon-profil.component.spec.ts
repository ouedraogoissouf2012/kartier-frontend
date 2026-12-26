import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideRouter } from '@angular/router';
import {
  CONFIANCE_PRESTATAIRE_REPOSITORY,
  PROFIL_PRESTATAIRE_REPOSITORY,
  VERIFICATION_IDENTITE_REPOSITORY,
} from '../../domain/repositories/prestataire.repositories';
import { EchecKyc } from '../../domain/models/echec-kyc.model';
import {
  ConfiancePrestataireRepositoryFactice,
  ProfilPrestataireRepositoryFactice,
  VerificationIdentiteRepositoryFactice,
} from '../../testing/depots-factices';
import { unTrustScore } from '../../../../shared/trust-score/testing/donnees';
import { unDossierKyc, unDossierRefuse, unProfil, unService } from '../../testing/donnees';
import { MonProfilComponent } from './mon-profil.component';

const PHOTO =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('MonProfilComponent', () => {
  let fixture: ComponentFixture<MonProfilComponent>;
  let composant: MonProfilComponent;
  let rendu: HTMLElement;
  let profils: ProfilPrestataireRepositoryFactice;
  let confiance: ConfiancePrestataireRepositoryFactice;
  let kyc: VerificationIdentiteRepositoryFactice;
  let snackBar: jasmine.SpyObj<MatSnackBar>;

  const lisible = (e: Element | null): string => e?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const afficherProfil = (profil = unProfil()): void => {
    profils.monProfilAppels.repondre(profil);
    fixture.detectChanges();
  };

  beforeEach(() => {
    profils = new ProfilPrestataireRepositoryFactice();
    confiance = new ConfiancePrestataireRepositoryFactice();
    kyc = new VerificationIdentiteRepositoryFactice();
    snackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);
    TestBed.configureTestingModule({
      imports: [MonProfilComponent, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        { provide: PROFIL_PRESTATAIRE_REPOSITORY, useValue: profils },
        { provide: CONFIANCE_PRESTATAIRE_REPOSITORY, useValue: confiance },
        { provide: VERIFICATION_IDENTITE_REPOSITORY, useValue: kyc },
      ],
    }).overrideComponent(MonProfilComponent, {
      add: { providers: [{ provide: MatSnackBar, useValue: snackBar }] },
    });
    fixture = TestBed.createComponent(MonProfilComponent);
    composant = fixture.componentInstance;
    rendu = fixture.nativeElement;
    fixture.detectChanges();
  });

  describe('chargement et erreur du profil', () => {
    it('charge en parallèle le profil, le statut de vérification et les statistiques, et annonce le chargement', () => {
      expect(profils.monProfilAppels.nombre).toBe(1);
      expect(kyc.monDossierAppels.nombre).toBe(1);
      expect(profils.statistiquesAppels.nombre).toBe(1);
      expect(lisible(rendu.querySelector('[role="status"]'))).toContain('Chargement de votre profil');
      expect(rendu.querySelector('.mp__heros')).toBeNull();
    });

    it("affiche l'échec du chargement du profil et permet de tout recharger", () => {
      profils.monProfilAppels.echouer(new HttpErrorResponse({ status: 500 }));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('[role="alert"]'))).toContain('Impossible de charger votre profil');
      rendu.querySelector<HTMLButtonElement>('.mp__reessayer')!.click();
      fixture.detectChanges();
      expect(profils.monProfilAppels.nombre).toBe(2);
      expect(kyc.monDossierAppels.nombre).toBe(2);
      expect(profils.statistiquesAppels.nombre).toBe(2);
    });
  });

  describe('héros : photo, identité, badge vérifié, statistiques du profil', () => {
    it('affiche nom, e-mail, quartier, et les statistiques du profil (note, évaluations, services)', () => {
      afficherProfil(unProfil({
        nom: 'Awa Koné', email: 'awa@exemple.ci', quartierNom: 'Cocody', noteMoyenne: 4.6, nbEvaluations: 12,
        services: [unService({ id: 's1' }), unService({ id: 's2' })],
      }));
      expect(lisible(rendu.querySelector('.mp__nom'))).toBe('Awa Koné');
      expect(lisible(rendu.querySelector('.mp__email'))).toBe('awa@exemple.ci');
      expect(lisible(rendu.querySelector('.mp__quartier'))).toContain('Cocody');
      expect(lisible(rendu.querySelector('.mp__note .mp__chiffre'))).toBe('4,6');
      expect(lisible(rendu.querySelector('.mp__evaluations .mp__chiffre'))).toBe('12');
      expect(lisible(rendu.querySelector('.mp__services .mp__chiffre'))).toBe('2');
    });

    it('affiche « — » sans note moyenne, et aucune étoile pleine', () => {
      afficherProfil(unProfil({ noteMoyenne: null, nbEvaluations: 0 }));
      expect(lisible(rendu.querySelector('.mp__note .mp__chiffre'))).toBe('—');
      expect(rendu.querySelectorAll('.mp__etoile--pleine').length).toBe(0);
    });

    it('remplit les étoiles selon la note arrondie', () => {
      afficherProfil(unProfil({ noteMoyenne: 3.6 }));
      expect(rendu.querySelectorAll('.mp__etoile--pleine').length).toBe(4);
      expect(rendu.querySelector('.mp__etoiles')?.getAttribute('aria-label')).toBe('Note moyenne : 3,6 sur 5');
    });

    it('affiche la photo du profil, ou les initiales sans photo', () => {
      afficherProfil(unProfil({ photoUrl: PHOTO }));
      expect(rendu.querySelector('app-avatar img')?.getAttribute('src')).toBe(PHOTO);
    });

    it('affiche les initiales quand le prestataire n’a pas de photo', () => {
      afficherProfil(unProfil({ nom: 'Awa Koné', photoUrl: null }));
      expect(lisible(rendu.querySelector('app-avatar'))).toBe('AK');
    });

    it('affiche le badge « Identité vérifiée » seulement quand la pièce est validée', () => {
      afficherProfil();
      kyc.monDossierAppels.repondre(unDossierKyc({ statut: 'APPROVED' }));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('.mp__heros app-badge-verification'))).toBe('verified Identité vérifiée');
    });

    it("n'affiche pas « Identité vérifiée » tant que la pièce est en examen", () => {
      afficherProfil();
      kyc.monDossierAppels.repondre(unDossierKyc({ statut: 'PENDING' }));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('.mp__heros app-badge-verification'))).not.toContain('Identité vérifiée');
      expect(lisible(rendu.querySelector('.mp__heros app-badge-verification'))).toContain('Vérification en cours');
    });
  });

  describe('vérification d’identité (#9)', () => {
    it('place la tuile entre le héros et la grille, avec le statut lu une seule fois pour le badge et la tuile', () => {
      afficherProfil();
      kyc.monDossierAppels.repondre(unDossierRefuse());
      fixture.detectChanges();
      const tuile = rendu.querySelector('app-tuile-verification');
      expect(tuile?.previousElementSibling?.classList).toContain('mp__heros');
      expect(tuile?.nextElementSibling?.classList).toContain('mp__grille');
      expect(lisible(tuile!.querySelector('.tv__resume'))).toBe('Pièce refusée : envoyez-en une autre');
      expect(tuile!.querySelector('a')?.getAttribute('href')).toBe('/prestataire/profil/verification-identite');
      expect(kyc.monDossierAppels.nombre).toBe(1);
    });

    it('dit le statut indisponible sans masquer le reste du profil', () => {
      afficherProfil();
      kyc.monDossierAppels.echouer(new EchecKyc('HORS_LIGNE'));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('app-tuile-verification .tv__resume'))).toBe('Statut indisponible pour l’instant');
      expect(lisible(rendu.querySelector('.mp__heros app-badge-verification'))).toContain('statut indisponible');
      expect(rendu.querySelector('.mp__nom')).not.toBeNull();
    });
  });

  describe('Trust Score', () => {
    it("demande le Trust Score du prestataire identifié par le serveur (pas par le stockage local)", () => {
      expect(confiance.trustScoreAppels.nombre).toBe(0);
      afficherProfil(unProfil({ id: 'id-serveur' }));
      expect(confiance.trustScoreAppels.parametres()).toEqual(['id-serveur']);
    });

    it('affiche le score une fois calculé', () => {
      afficherProfil();
      expect(lisible(rendu.querySelector('app-trust-score [role="status"]'))).toContain('Calcul du Trust Score');
      confiance.trustScoreAppels.repondre(unTrustScore({ score: 81 }));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('app-trust-score .ts__score'))).toBe('81');
    });

    it('s’adresse au prestataire lui-même, sans la lecture en niveaux destinée aux clients', () => {
      afficherProfil();
      confiance.trustScoreAppels.repondre(unTrustScore({ score: 81 }));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('app-trust-score .ts__sous-titre'))).toContain('votre activité');
      expect(rendu.querySelector('app-trust-score app-niveau-confiance')).toBeNull();
      expect(rendu.querySelector('app-trust-score .ts__reperes')).toBeNull();
    });

    it("affiche l'échec du Trust Score sans masquer le reste du profil, et le recharge à la demande", () => {
      afficherProfil();
      confiance.trustScoreAppels.echouer(new HttpErrorResponse({ status: 404, error: { message: 'Prestataire introuvable' } }));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('app-trust-score [role="alert"]'))).toContain('Prestataire introuvable');
      expect(rendu.querySelector('.mp__heros')).not.toBeNull();
      rendu.querySelector<HTMLButtonElement>('app-trust-score .ts__reessayer')!.click();
      expect(confiance.trustScoreAppels.nombre).toBe(2);
      expect(confiance.trustScoreAppels.parametres()).toEqual(['u1']);
    });
  });

  describe("statistiques d'activité", () => {
    beforeEach(() => afficherProfil());

    it('affiche les demandes reçues et les prestations réalisées dans des cartes de statistique du design system', () => {
      profils.statistiquesAppels.repondre({ totalDemandes: 17, demandesTerminees: 11 });
      fixture.detectChanges();
      const cartes = Array.from(rendu.querySelectorAll('.mp__activite .k-stat-card'));
      expect(cartes.map((c) => lisible(c.querySelector('.k-stat-value')))).toEqual(['17', '11']);
      expect(cartes.map((c) => lisible(c.querySelector('.k-stat-label')))).toEqual(['Demandes reçues', 'Prestations réalisées']);
    });

    it("n'affiche ni taux d'acceptation ni revenus : le backend ne fournit pas de valeur juste (#27) ni de revenus", () => {
      profils.statistiquesAppels.repondre({ totalDemandes: 17, demandesTerminees: 11 });
      fixture.detectChanges();
      const texte = lisible(rendu.querySelector('.mp__activite'));
      expect(texte).not.toContain('acceptation');
      expect(texte).not.toContain('Revenus');
    });

    it("affiche l'échec des statistiques, distinct de zéro, et permet de réessayer", () => {
      profils.statistiquesAppels.echouer(new HttpErrorResponse({ status: 500 }));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('.mp__activite [role="alert"]'))).toContain('Statistiques indisponibles');
      expect(rendu.querySelector('.mp__activite .k-stat-value')).toBeNull();
      rendu.querySelector<HTMLButtonElement>('.mp__activite .mp__stats-reessayer')!.click();
      expect(profils.statistiquesAppels.nombre).toBe(2);
    });
  });

  describe('modification du profil', () => {
    beforeEach(() => afficherProfil(unProfil({ nom: 'Awa Koné', telephone: '+225 01 02 03 04', photoUrl: null })));

    it('préremplit le formulaire avec le profil du serveur', () => {
      expect(composant.formulaire.getRawValue()).toEqual({ nom: 'Awa Koné', telephone: '+225 01 02 03 04', photoUrl: '' });
    });

    it('le bouton d’enregistrement est le bouton primaire du design system, inactif tant que rien ne change', () => {
      const bouton = rendu.querySelector<HTMLButtonElement>('.mp__enregistrer')!;
      expect(bouton.classList).toContain('k-btn-primary');
      expect(bouton.disabled).toBeTrue();
    });

    it('applique les contraintes du backend : nom de 2 à 100 caractères, téléphone de 20 au plus, photo en https', () => {
      const { nom, telephone, photoUrl } = composant.formulaire.controls;
      nom.setValue(' A ');
      expect(nom.hasError('minlength')).toBeTrue();
      nom.setValue('   ');
      expect(nom.hasError('vide')).toBeTrue();
      nom.setValue('A'.repeat(101));
      expect(nom.hasError('maxlength')).toBeTrue();
      telephone.setValue('0'.repeat(21));
      expect(telephone.hasError('maxlength')).toBeTrue();
      photoUrl.setValue('http://exemple.ci/awa.jpg');
      expect(photoUrl.hasError('urlHttps')).toBeTrue();
    });

    it('envoie les champs nettoyés ; un champ vidé part en chaîne vide pour être effacé', () => {
      composant.formulaire.setValue({ nom: '  Awa K.  ', telephone: '', photoUrl: ' https://exemple.ci/awa.jpg ' });
      composant.formulaire.markAsDirty();
      composant.enregistrer();
      expect(profils.mettreAJourAppels.parametres()).toEqual([
        { nom: 'Awa K.', telephone: '', photoUrl: 'https://exemple.ci/awa.jpg' },
      ]);
    });

    it('affiche le profil renvoyé par le serveur après enregistrement (héros et formulaire)', () => {
      composant.formulaire.controls.nom.setValue('Awa K.');
      composant.formulaire.markAsDirty();
      composant.enregistrer();
      profils.mettreAJourAppels.repondre(unProfil({ nom: 'Awa K. (serveur)' }));
      fixture.detectChanges();
      expect(lisible(rendu.querySelector('.mp__nom'))).toBe('Awa K. (serveur)');
      expect(composant.formulaire.controls.nom.value).toBe('Awa K. (serveur)');
      expect(composant.formulaire.pristine).toBeTrue();
      expect(snackBar.open).toHaveBeenCalledWith('Profil mis à jour', 'OK', jasmine.any(Object));
    });

    it("n'envoie pas un formulaire invalide ni deux fois le même enregistrement", () => {
      composant.formulaire.controls.nom.setValue('A');
      composant.formulaire.markAsDirty();
      composant.enregistrer();
      expect(profils.mettreAJourAppels.nombre).toBe(0);
      composant.formulaire.controls.nom.setValue('Awa');
      composant.enregistrer();
      composant.enregistrer();
      expect(profils.mettreAJourAppels.nombre).toBe(1);
    });

    it('garde la saisie et affiche le refus du serveur quand la mise à jour échoue', () => {
      composant.formulaire.controls.nom.setValue('Awa K.');
      composant.formulaire.markAsDirty();
      composant.enregistrer();
      profils.mettreAJourAppels.echouer(new HttpErrorResponse({ status: 400, error: { message: 'Nom invalide' } }));
      fixture.detectChanges();
      expect(snackBar.open).toHaveBeenCalledWith('Nom invalide', 'OK', jasmine.any(Object));
      expect(composant.formulaire.controls.nom.value).toBe('Awa K.');
      expect(rendu.querySelector<HTMLButtonElement>('.mp__enregistrer')!.disabled).toBeFalse();
    });
  });
});
