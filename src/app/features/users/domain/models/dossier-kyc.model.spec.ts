import { unDossierKyc } from '../../testing/donnees';
import {
  MOTIF_REFUS_LONGUEUR_MAX,
  affichagePiece,
  dossierNonSoumis,
  erreurMotifRefus,
  libelleTypeDocument,
  messageErreurMotif,
  peutExaminer,
  presentationKyc,
  refus,
  typeMimeNormalise,
  validation,
} from './dossier-kyc.model';

describe('Dossier KYC (administration)', () => {
  describe('présentation du statut', () => {
    it('signale une pièce en attente comme « À examiner », la seule à appeler une action', () => {
      expect(presentationKyc('PENDING')).toEqual({ libelle: 'À examiner', icone: 'hourglass_top', ton: 'attente' });
    });

    it('distingue une pièce validée, refusée ou jamais soumise', () => {
      expect(presentationKyc('APPROVED')).toEqual({ libelle: 'Validée', icone: 'verified_user', ton: 'succes' });
      expect(presentationKyc('REJECTED')).toEqual({ libelle: 'Refusée', icone: 'gpp_bad', ton: 'danger' });
      expect(presentationKyc('NOT_SUBMITTED')).toEqual({ libelle: 'Non soumise', icone: 'remove_moderator', ton: 'neutre' });
    });

    it('garde lisible un statut inconnu (ajouté au backend avant le frontend), en neutre', () => {
      expect(presentationKyc('SUSPENDED')).toEqual({ libelle: 'SUSPENDED', icone: 'help_outline', ton: 'neutre' });
      expect(presentationKyc('ARCHIVED')).toEqual({ libelle: 'ARCHIVED', icone: 'help_outline', ton: 'neutre' });
    });
  });

  it("représente l'absence de dossier par un dossier « non soumis », sans aucune date", () => {
    expect(dossierNonSoumis('p1')).toEqual({
      prestataireId: 'p1', statut: 'NOT_SUBMITTED', typeDocument: null, soumisLe: null, decideLe: null, motifRefus: null,
    });
  });

  it("ne propose l'examen que d'une pièce en attente (le serveur refuse les autres, 409)", () => {
    expect(peutExaminer(unDossierKyc({ statut: 'PENDING' }))).toBeTrue();
    for (const statut of ['APPROVED', 'REJECTED', 'NOT_SUBMITTED', 'SUSPENDED']) {
      expect(peutExaminer(unDossierKyc({ statut }))).withContext(statut).toBeFalse();
    }
  });

  it('nomme le format de la pièce', () => {
    expect(libelleTypeDocument('JPEG')).toBe('Photo JPEG');
    expect(libelleTypeDocument('PNG')).toBe('Image PNG');
    expect(libelleTypeDocument('PDF')).toBe('Document PDF');
    expect(libelleTypeDocument('TIFF')).toBe('TIFF');
    expect(libelleTypeDocument(null)).toBe('Format inconnu');
  });

  describe('affichage de la pièce', () => {
    it("n'affiche dans la page que les images (une balise img n'exécute rien)", () => {
      expect(affichagePiece('image/jpeg')).toBe('image');
      expect(affichagePiece('image/png')).toBe('image');
    });

    it('ouvre un PDF à part, et refuse tout autre format (SVG, HTML…)', () => {
      expect(affichagePiece('application/pdf')).toBe('pdf');
      expect(affichagePiece('image/svg+xml')).toBe('non-pris-en-charge');
      expect(affichagePiece('text/html')).toBe('non-pris-en-charge');
      expect(affichagePiece('')).toBe('non-pris-en-charge');
    });

    it('ignore la casse et les paramètres du type annoncé', () => {
      expect(affichagePiece('Image/PNG')).toBe('image');
      expect(affichagePiece('application/pdf; charset=binary')).toBe('pdf');
      expect(typeMimeNormalise(' Application/PDF ; x=y')).toBe('application/pdf');
    });
  });

  describe('motif de refus (règles de DossierKyc.decider)', () => {
    it('est obligatoire : vide ou blanc est refusé', () => {
      expect(erreurMotifRefus('')).toBe('obligatoire');
      expect(erreurMotifRefus('   \n\t ')).toBe('obligatoire');
    });

    it(`compte ${MOTIF_REFUS_LONGUEUR_MAX} caractères au plus, après suppression des blancs de bord`, () => {
      expect(MOTIF_REFUS_LONGUEUR_MAX).toBe(400);
      expect(erreurMotifRefus('a'.repeat(400))).toBeNull();
      expect(erreurMotifRefus(`  ${'a'.repeat(400)}  `)).toBeNull();
      expect(erreurMotifRefus('a'.repeat(401))).toBe('trop-long');
    });

    it('refuse les caractères de contrôle, sauf saut de ligne, retour chariot et tabulation', () => {
      expect(erreurMotifRefus('Photo floue\nReprenez-la\r\n\tmerci')).toBeNull();
      expect(erreurMotifRefus('Photo\u0000floue')).toBe('caractere-interdit');
      expect(erreurMotifRefus('Photo\u001Bfloue')).toBe('caractere-interdit');
      expect(erreurMotifRefus('Photo\u007Ffloue')).toBe('caractere-interdit');
      expect(erreurMotifRefus('Photo\u0085floue')).toBe('caractere-interdit');
    });

    it('explique chaque refus', () => {
      expect(messageErreurMotif('obligatoire')).toBe('Indiquez le motif du refus : il est transmis au prestataire.');
      expect(messageErreurMotif('trop-long')).toBe('Le motif ne doit pas dépasser 400 caractères.');
      expect(messageErreurMotif('caractere-interdit')).toBe('Le motif contient des caractères non autorisés.');
    });

    it('envoie le motif sans ses blancs de bord ; une validation ne porte aucun motif', () => {
      expect(refus('  Photo illisible  ')).toEqual({ statut: 'REJECTED', motif: 'Photo illisible' });
      expect(validation()).toEqual({ statut: 'APPROVED' });
    });
  });
});
