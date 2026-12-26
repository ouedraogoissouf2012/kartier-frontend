import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subject } from 'rxjs';
import { appliquerThemeDeTest } from '../../../../core/theme/testing/theme-de-test';
import { Confirmation } from '../../../../shared/confirmation/confirmation';
import { ConfirmationFactice } from '../../../../shared/testing/confirmation-factice';
import { Compte } from '../../domain/models/compte.model';
import { DossierKyc } from '../../domain/models/dossier-kyc.model';
import {
  COMPTES_REPOSITORY,
  KYC_ADMIN_REPOSITORY,
  TRUST_SCORES_REPOSITORY,
} from '../../domain/repositories/utilisateurs.repositories';
import { ComptesRepositoryFactice, KycAdminRepositoryFactice, TrustScoresRepositoryFactice } from '../../testing/depots-factices';
import { unCompte, unDossierKyc, unTrustScore } from '../../testing/donnees';
import { contrasteDe } from '../../../../core/theme/testing/lisibilite';
import { ExamenKycComponent, ResultatExamen } from '../components/examen-kyc.component';
import { ProfilPublicComponent } from '../components/profil-public.component';
import { UsersListComponent } from './users-list.component';

const lisible = (texte: string | null | undefined): string => (texte ?? '').replace(/\s+/g, ' ').trim();

describe('UsersListComponent', () => {
  let fixture: ComponentFixture<UsersListComponent>;
  let rendu: HTMLElement;
  let comptesDepot: ComptesRepositoryFactice;
  let kycDepot: KycAdminRepositoryFactice;
  let trustDepot: TrustScoresRepositoryFactice;
  let confirmation: ConfirmationFactice;
  let snackBar: jasmine.SpyObj<MatSnackBar>;
  let dialog: jasmine.SpyObj<MatDialog>;
  let fermeture: Subject<ResultatExamen | undefined>;

  const awa = unCompte({ id: 'p1', nom: 'Awa Koné', email: 'awa@exemple.ci', role: 'PRESTATAIRE', createdAt: '2026-12-20T09:00:00' });
  const yao = unCompte({ id: 'p2', nom: 'Yao Brou', email: 'yao@exemple.ci', role: 'PRESTATAIRE', verifie: true, createdAt: '2026-12-19T09:00:00' });
  const koffi = unCompte({ id: 'c1', nom: 'Koffi Aka', email: 'koffi@exemple.ci', role: 'CLIENT', createdAt: '2026-12-18T09:00:00' });
  const eve = unCompte({ id: 'a1', nom: 'Ève Diallo', email: 'eve@kartier.ci', role: 'ADMIN', createdAt: '2026-01-01T09:00:00' });
  const COMPTES: readonly Compte[] = [eve, koffi, yao, awa];
  const DOSSIERS: readonly DossierKyc[] = [
    unDossierKyc({ prestataireId: 'p1', statut: 'PENDING', soumisLe: '2026-12-21T10:00:00' }),
    unDossierKyc({ prestataireId: 'p2', statut: 'APPROVED', decideLe: '2026-12-20T08:00:00' }),
  ];

  const detecter = (): void => fixture.detectChanges();
  const chargerComptes = (comptes: readonly Compte[] = COMPTES, indice?: number): void => {
    comptesDepot.listerAppels.repondre(comptes, indice);
    detecter();
  };
  const chargerDossiers = (dossiers: readonly DossierKyc[] = DOSSIERS, indice?: number): void => {
    kycDepot.dossiersAppels.repondre(dossiers, indice);
    detecter();
  };
  const tout = (): void => {
    chargerComptes();
    chargerDossiers();
  };
  const noms = (): string[] => Array.from(rendu.querySelectorAll('.tc__nom')).map((n) => lisible(n.textContent));
  const ligne = (nom: string): HTMLElement =>
    Array.from(rendu.querySelectorAll<HTMLElement>('tr.tc__ligne')).find((l) => lisible(l.querySelector('.tc__nom')?.textContent) === nom)!;
  const bouton = (libelle: string): HTMLButtonElement => rendu.querySelector<HTMLButtonElement>(`button[aria-label="${libelle}"]`)!;
  const cliquer = (element: HTMLElement): void => {
    element.click();
    detecter();
  };
  const confirmer = (reponse: boolean): void => {
    confirmation.demandes.repondre(reponse);
    detecter();
  };
  const trustDemandes = (): string[] =>
    Array.from({ length: trustDepot.trustScoreAppels.nombre }, (_, i) => trustDepot.trustScoreAppels.parametres(i)[0]);
  const vue = (libelle: string): HTMLButtonElement =>
    Array.from(rendu.querySelectorAll<HTMLButtonElement>('.fa__vue')).find((b) => lisible(b.textContent).startsWith(libelle))!;

  beforeEach(() => {
    comptesDepot = new ComptesRepositoryFactice();
    kycDepot = new KycAdminRepositoryFactice();
    trustDepot = new TrustScoresRepositoryFactice();
    confirmation = new ConfirmationFactice();
    snackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);
    fermeture = new Subject();
    dialog = jasmine.createSpyObj<MatDialog>('MatDialog', ['open']);
    dialog.open.and.returnValue({ afterClosed: () => fermeture.asObservable() } as never);
    TestBed.configureTestingModule({
      imports: [UsersListComponent, NoopAnimationsModule],
      providers: [
        { provide: COMPTES_REPOSITORY, useValue: comptesDepot },
        { provide: KYC_ADMIN_REPOSITORY, useValue: kycDepot },
        { provide: TRUST_SCORES_REPOSITORY, useValue: trustDepot },
        { provide: Confirmation, useValue: confirmation },
      ],
    }).overrideComponent(UsersListComponent, {
      add: { providers: [{ provide: MatSnackBar, useValue: snackBar }, { provide: MatDialog, useValue: dialog }] },
    });
    fixture = TestBed.createComponent(UsersListComponent);
    rendu = fixture.nativeElement;
    detecter();
  });

  afterEach(() => appliquerThemeDeTest(false));

  describe('chargement, vide, erreur', () => {
    it('lit les comptes et les pièces d’identité à l’ouverture, et annonce le chargement', () => {
      expect(comptesDepot.listerAppels.nombre).toBe(1);
      expect(kycDepot.dossiersAppels.nombre).toBe(1);
      expect(lisible(rendu.querySelector('[role="status"]')?.textContent)).toBe('Chargement des comptes…');
      expect(rendu.querySelector('app-tableau-comptes')).toBeNull();
    });

    it('distingue l’absence de comptes d’un échec', () => {
      chargerComptes([]);
      expect(lisible(rendu.querySelector('.ul__vide-titre')?.textContent)).toBe('Aucun compte pour l’instant');
      expect(rendu.querySelector('[role="alert"]')).toBeNull();
    });

    it('montre l’échec de la lecture des comptes et permet de réessayer', () => {
      comptesDepot.listerAppels.echouer(new HttpErrorResponse({ status: 0 }));
      detecter();
      expect(lisible(rendu.querySelector('.ul__erreur p')?.textContent)).toBe('Serveur injoignable. Vérifiez votre connexion puis réessayez.');
      cliquer(rendu.querySelector<HTMLButtonElement>('.ul__erreur button')!);
      expect(comptesDepot.listerAppels.nombre).toBe(2);
      expect(rendu.querySelector('[role="status"]')).not.toBeNull();
    });

    it('n’expose jamais le message d’une erreur serveur (5xx)', () => {
      comptesDepot.listerAppels.echouer(new HttpErrorResponse({ status: 500, error: { message: 'SQLException: …' } }));
      detecter();
      expect(lisible(rendu.querySelector('.ul__erreur p')?.textContent)).toBe('Impossible de charger les comptes.');
    });

    it('administre les comptes même si les pièces d’identité n’ont pas pu être lues', () => {
      chargerComptes();
      kycDepot.dossiersAppels.echouer(new HttpErrorResponse({ status: 403, error: { message: 'Accès réservé aux administrateurs' } }));
      detecter();
      expect(lisible(rendu.querySelector('.ul__alerte p')?.textContent))
        .toBe('Les pièces d’identité n’ont pas pu être chargées : Accès réservé aux administrateurs');
      expect(noms().length).toBe(4);
      expect(lisible(ligne('Awa Koné').querySelector('.bk')?.textContent)).toContain('Indisponible');
      expect(bouton('Désactiver le compte de Awa Koné')).not.toBeNull();
      expect(lisible(vue('Pièces à examiner').textContent)).toBe('Pièces à examiner ?');
      cliquer(rendu.querySelector<HTMLButtonElement>('.ul__alerte button')!);
      expect(kycDepot.dossiersAppels.nombre).toBe(2);
      expect(comptesDepot.listerAppels.nombre).toBe(1);
      chargerDossiers(DOSSIERS, 1);
      expect(rendu.querySelector('.ul__alerte')).toBeNull();
      expect(lisible(ligne('Awa Koné').querySelector('.bk')?.textContent)).toContain('À examiner');
    });
  });

  describe('annuaire', () => {
    it('liste les inscriptions les plus récentes d’abord, avec le nombre de comptes de chaque vue', () => {
      tout();
      expect(noms()).toEqual(['Awa Koné', 'Yao Brou', 'Koffi Aka', 'Ève Diallo']);
      expect(lisible(vue('Tous').textContent)).toBe('Tous 4');
      expect(lisible(vue('Prestataires').textContent)).toBe('Prestataires 2');
      expect(lisible(rendu.querySelector('.ul__masque')?.textContent)).toBe('4 comptes : Tous');
    });

    it('ne lit le Trust Score que des prestataires affichés', () => {
      tout();
      expect(trustDemandes()).toEqual(['p1', 'p2']);
      trustDepot.trustScoreAppels.repondre(unTrustScore({ prestataireId: 'p1', score: 64 }), 0);
      detecter();
      expect(lisible(ligne('Awa Koné').querySelector('.bt__valeur')?.textContent)).toBe('64');
      expect(ligne('Yao Brou').querySelector('.bt__attente')).not.toBeNull();
    });

    it('signale les pièces à examiner et mène à leur file', () => {
      tout();
      expect(lisible(rendu.querySelector('.ul__file p')?.textContent)).toBe('1 pièce d’identité attend un examen.');
      cliquer(rendu.querySelector<HTMLButtonElement>('.ul__file button')!);
      expect(noms()).toEqual(['Awa Koné']);
      expect(vue('Pièces à examiner').getAttribute('aria-pressed')).toBe('true');
      expect(rendu.querySelector('.ul__file')).toBeNull();
    });

    it('accorde le pluriel quand plusieurs pièces attendent', () => {
      chargerComptes();
      chargerDossiers([unDossierKyc({ prestataireId: 'p1' }), unDossierKyc({ prestataireId: 'p2' })]);
      expect(lisible(rendu.querySelector('.ul__file p')?.textContent)).toBe('2 pièces d’identité attendent un examen.');
    });

    it('filtre par vue et par recherche, et dit quand rien ne correspond', () => {
      tout();
      cliquer(vue('Clients'));
      expect(noms()).toEqual(['Koffi Aka']);
      const champ = rendu.querySelector<HTMLInputElement>('input[type="search"]')!;
      champ.value = 'awa';
      champ.dispatchEvent(new Event('input'));
      detecter();
      expect(rendu.querySelector('app-tableau-comptes')).toBeNull();
      expect(lisible(rendu.querySelector('.ul__aucun p')?.textContent)).toBe('Aucun compte ne correspond à « awa » dans « Clients ».');
      cliquer(rendu.querySelector<HTMLButtonElement>('.ul__aucun button')!);
      expect(champ.value).toBe('');
      expect(noms()).toEqual(['Koffi Aka']);
    });

    it('propose de revenir à tous les comptes depuis une vue vide', () => {
      chargerComptes([awa, koffi]);
      chargerDossiers([]);
      cliquer(vue('Désactivés'));
      expect(lisible(rendu.querySelector('.ul__aucun p')?.textContent)).toBe('Aucun compte dans cette vue.');
      cliquer(rendu.querySelector<HTMLButtonElement>('.ul__aucun button')!);
      expect(noms()).toEqual(['Awa Koné', 'Koffi Aka']);
      cliquer(vue('Pièces à examiner'));
      expect(lisible(rendu.querySelector('.ul__aucun p')?.textContent)).toBe('Aucune pièce d’identité à examiner.');
    });

    it('découpe en pages de 20, revient à la première page à chaque filtre, et ne lit que les Trust Scores affichés', () => {
      const beaucoup = Array.from({ length: 25 }, (_, i) =>
        unCompte({ id: `p${i}`, nom: `Prestataire ${String(i).padStart(2, '0')}`, createdAt: `2026-12-${String(i + 1).padStart(2, '0')}T09:00:00` }));
      chargerComptes(beaucoup);
      chargerDossiers([]);
      expect(noms().length).toBe(20);
      expect(noms()[0]).toBe('Prestataire 24');
      expect(trustDemandes().length).toBe(4);
      cliquer(bouton('Page suivante'));
      expect(noms()).toEqual(['Prestataire 04', 'Prestataire 03', 'Prestataire 02', 'Prestataire 01', 'Prestataire 00']);
      expect(trustDemandes().slice(4)).toEqual(['p4', 'p3', 'p2', 'p1']);
      cliquer(vue('Prestataires'));
      expect(noms().length).toBe(20);
      expect(lisible(rendu.querySelector('.pg__position')?.textContent)).toBe('Page 1 sur 2');
    });
  });

  describe('activation d’un compte', () => {
    beforeEach(() => tout());

    it('demande confirmation et n’appelle rien si l’administrateur renonce', () => {
      cliquer(bouton('Désactiver le compte de Awa Koné'));
      expect(confirmation.demandes.parametres()[0].titre).toBe('Désactiver le compte de Awa Koné ?');
      confirmer(false);
      expect(comptesDepot.activationAppels.nombre).toBe(0);
    });

    it('après confirmation, bloque la ligne, affiche le compte enregistré et relit son Trust Score', () => {
      cliquer(bouton('Désactiver le compte de Awa Koné'));
      confirmer(true);
      expect(comptesDepot.activationAppels.parametres()).toEqual(['p1']);
      expect(ligne('Awa Koné').getAttribute('aria-busy')).toBe('true');
      const avant = trustDemandes().length;
      comptesDepot.activationAppels.repondre({ ...awa, actif: false });
      detecter();
      expect(ligne('Awa Koné').hasAttribute('aria-busy')).toBeFalse();
      expect(lisible(ligne('Awa Koné').querySelector('.tc__c-compte .tc__etat')?.textContent)).toBe('block Désactivé');
      expect(bouton('Réactiver le compte de Awa Koné')).not.toBeNull();
      expect(snackBar.open).toHaveBeenCalledWith('Compte de Awa Koné désactivé.', 'OK', { duration: 4000 });
      expect(trustDemandes().slice(avant)).toEqual(['p1']);
      expect(comptesDepot.listerAppels.nombre).toBe(1);
    });

    it('affiche tel quel ce que le serveur renvoie, badge « vérifié » compris (#26 non contourné)', () => {
      cliquer(bouton('Désactiver le compte de Yao Brou'));
      confirmer(true);
      comptesDepot.activationAppels.repondre({ ...yao, actif: false, verifie: false });
      detecter();
      expect(lisible(ligne('Yao Brou').querySelector('.tc__c-verification .tc__etat')?.textContent)).toBe('Non vérifié');
    });

    it('signale un compte changé entre-temps par un autre administrateur et relit la liste sans la masquer', () => {
      cliquer(bouton('Désactiver le compte de Awa Koné'));
      confirmer(true);
      comptesDepot.activationAppels.repondre({ ...awa, actif: true });
      detecter();
      expect(snackBar.open).toHaveBeenCalledWith(
        'Le compte de Awa Koné avait changé entre-temps : il est maintenant actif. Vérifiez avant de recommencer.', 'OK', { duration: 4000 });
      expect(comptesDepot.listerAppels.nombre).toBe(2);
      expect(noms().length).toBe(4);
      comptesDepot.listerAppels.echouer(new HttpErrorResponse({ status: 0 }), 1);
      detecter();
      expect(noms().length).toBe(4);
    });

    it('montre le refus du serveur et libère la ligne', () => {
      cliquer(bouton('Désactiver le compte de Koffi Aka'));
      confirmer(true);
      comptesDepot.activationAppels.echouer(new HttpErrorResponse({ status: 403, error: { message: 'Accès refusé' } }));
      detecter();
      expect(snackBar.open).toHaveBeenCalledWith('Accès refusé', 'OK', { duration: 4000 });
      expect(ligne('Koffi Aka').hasAttribute('aria-busy')).toBeFalse();
      expect(bouton('Désactiver le compte de Koffi Aka').disabled).toBeFalse();
    });

    it('n’expose jamais le message d’une erreur serveur (5xx)', () => {
      cliquer(bouton('Désactiver le compte de Koffi Aka'));
      confirmer(true);
      comptesDepot.activationAppels.echouer(new HttpErrorResponse({ status: 500, error: { message: 'IllegalStateException' } }));
      detecter();
      expect(snackBar.open).toHaveBeenCalledWith('L’action n’a pas abouti. Réessayez.', 'OK', { duration: 4000 });
    });

    it('n’envoie qu’une action à la fois par compte, même confirmée deux fois', () => {
      cliquer(bouton('Désactiver le compte de Koffi Aka'));
      cliquer(bouton('Désactiver le compte de Koffi Aka'));
      confirmer(true);
      confirmation.demandes.repondre(true, 0);
      detecter();
      expect(comptesDepot.activationAppels.nombre).toBe(1);
    });
  });

  describe('badge « vérifié »', () => {
    beforeEach(() => tout());

    it('prévient, dans la confirmation, que la pièce d’identité n’est pas validée', () => {
      cliquer(bouton('Marquer comme vérifié : Awa Koné'));
      expect(confirmation.demandes.parametres()[0].consequences).toContain('Attention : sa pièce d’identité n’a pas été validée (À examiner).');
    });

    it('après confirmation, affiche le compte enregistré, relit son Trust Score et l’annonce', () => {
      cliquer(bouton('Marquer comme vérifié : Awa Koné'));
      confirmer(true);
      expect(comptesDepot.verificationAppels.parametres()).toEqual(['p1']);
      expect(ligne('Awa Koné').querySelector('.tc__action--secondaire mat-spinner')).not.toBeNull();
      const avant = trustDemandes().length;
      comptesDepot.verificationAppels.repondre({ ...awa, verifie: true });
      detecter();
      expect(lisible(ligne('Awa Koné').querySelector('.tc__c-verification .tc__etat')?.textContent)).toBe('verified Vérifié');
      expect(snackBar.open).toHaveBeenCalledWith('Awa Koné est maintenant vérifié.', 'OK', { duration: 4000 });
      expect(trustDemandes().slice(avant)).toEqual(['p1']);
      expect(ligne('Awa Koné').querySelector('.bt__attente')).not.toBeNull();
    });

    it('signale un compte changé entre-temps et relit la liste', () => {
      cliquer(bouton('Retirer la vérification de Yao Brou'));
      confirmer(true);
      comptesDepot.verificationAppels.repondre({ ...yao, verifie: true });
      detecter();
      expect(snackBar.open.calls.mostRecent().args[0]).toContain('avait changé entre-temps');
      expect(comptesDepot.listerAppels.nombre).toBe(2);
    });
  });

  describe('examen d’une pièce d’identité', () => {
    beforeEach(() => tout());

    const ouvrir = (): MatDialogConfig => {
      cliquer(bouton('Examiner la pièce d’identité de Awa Koné'));
      expect(dialog.open).toHaveBeenCalledTimes(1);
      expect(dialog.open.calls.mostRecent().args[0]).toBe(ExamenKycComponent);
      return dialog.open.calls.mostRecent().args[1] as MatDialogConfig;
    };

    it('ouvre la boîte d’examen avec le compte et son dossier, et les ports de la page', () => {
      const config = ouvrir();
      expect(config.data).toEqual({ compte: awa, dossier: DOSSIERS[0] });
      expect(config.injector?.get(KYC_ADMIN_REPOSITORY)).toBe(kycDepot);
      expect(config.maxWidth).toBe('calc(100vw - 32px)');
    });

    it('affiche la décision enregistrée et l’annonce', () => {
      ouvrir();
      fermeture.next({ statut: 'decide', dossier: unDossierKyc({ prestataireId: 'p1', statut: 'APPROVED', decideLe: '2026-12-26T09:00:00' }) });
      detecter();
      expect(lisible(ligne('Awa Koné').querySelector('.bk')?.textContent)).toContain('Validée');
      expect(bouton('Examiner la pièce d’identité de Awa Koné')).toBeNull();
      expect(snackBar.open).toHaveBeenCalledWith('Pièce d’identité de Awa Koné validée.', 'OK', { duration: 4000 });
      expect(rendu.querySelector('.ul__file')).toBeNull();
    });

    it('relit les dossiers si la pièce a été décidée ailleurs entre-temps', () => {
      ouvrir();
      fermeture.next({ statut: 'perime', message: 'Ce dossier est APPROVED' });
      detecter();
      expect(snackBar.open).toHaveBeenCalledWith('Ce dossier est APPROVED', 'OK', { duration: 4000 });
      expect(kycDepot.dossiersAppels.nombre).toBe(2);
    });

    it('ne change rien si la boîte est fermée sans décision', () => {
      ouvrir();
      fermeture.next(undefined);
      detecter();
      expect(snackBar.open).not.toHaveBeenCalled();
      expect(kycDepot.dossiersAppels.nombre).toBe(1);
    });
  });

  it('ouvre le profil public d’un prestataire avec les ports de la page', () => {
    tout();
    cliquer(bouton('Voir le profil public de Yao Brou'));
    expect(dialog.open.calls.mostRecent().args[0]).toBe(ProfilPublicComponent);
    const config = dialog.open.calls.mostRecent().args[1] as MatDialogConfig;
    expect(config.data).toEqual({ compte: yao });
    expect(config.injector?.get(KYC_ADMIN_REPOSITORY)).toBe(kycDepot);
  });

  it('relance le calcul d’un Trust Score indisponible', () => {
    tout();
    trustDepot.trustScoreAppels.echouer(new HttpErrorResponse({ status: 500 }), 0);
    detecter();
    cliquer(bouton('Relancer le calcul du Trust Score de Awa Koné'));
    expect(trustDemandes()).toEqual(['p1', 'p2', 'p1']);
  });

  it('« Actualiser » relit les comptes, les pièces et les Trust Scores affichés', () => {
    tout();
    trustDepot.trustScoreAppels.repondre(unTrustScore({ prestataireId: 'p1' }), 0);
    trustDepot.trustScoreAppels.repondre(unTrustScore({ prestataireId: 'p2' }), 1);
    detecter();
    cliquer(rendu.querySelector<HTMLButtonElement>('.ul__actualiser')!);
    expect(comptesDepot.listerAppels.nombre).toBe(2);
    expect(kycDepot.dossiersAppels.nombre).toBe(2);
    chargerComptes(COMPTES, 1);
    expect(trustDemandes()).toEqual(['p1', 'p2', 'p1', 'p2']);
  });

  for (const sombre of [false, true]) {
    it(`garde lisibles (AA) le titre, les bandeaux et les boutons de la page en thème ${sombre ? 'sombre' : 'clair'}`, () => {
      appliquerThemeDeTest(sombre);
      chargerComptes();
      kycDepot.dossiersAppels.echouer(new HttpErrorResponse({ status: 0 }));
      detecter();
      const selecteurs = ['.ul__titre', '.ul__sous-titre', '.ul__actualiser .mdc-button__label', '.ul__alerte p', '.ul__alerte .mdc-button__label'];
      for (const selecteur of selecteurs) {
        const ratio = contrasteDe(rendu.querySelector<HTMLElement>(selecteur)!);
        expect(ratio).withContext(`${selecteur} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
      }
      cliquer(rendu.querySelector<HTMLButtonElement>('.ul__alerte button')!);
      chargerDossiers(DOSSIERS, 1);
      for (const selecteur of ['.ul__file p', '.ul__file .mdc-button__label']) {
        const ratio = contrasteDe(rendu.querySelector<HTMLElement>(selecteur)!);
        expect(ratio).withContext(`${selecteur} : ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
