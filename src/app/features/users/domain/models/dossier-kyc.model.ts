/**
 * Vérification d'identité d'un prestataire vue par l'administration (backend #8) : dossiers de la file d'examen
 * (`DossierKycResponse`, `GET /admin/kyc?statut=…`), pièce (`GET /admin/users/{id}/kyc-document`) et décision
 * (`PUT /admin/users/{id}/kyc-status`). Les règles de la décision reprennent celles de `DossierKyc.decider` : le
 * serveur reste l'autorité (400 / 409).
 */
export const STATUTS_KYC = ['NOT_SUBMITTED', 'PENDING', 'APPROVED', 'REJECTED'] as const;
export type StatutKyc = (typeof STATUTS_KYC)[number];

export interface DossierKyc {
  readonly prestataireId: string;
  /** Statut du backend ; un statut inconnu reste affiché tel quel, sans action. */
  readonly statut: string;
  /** JPEG, PNG ou PDF (reconnu par le serveur à ses octets) ; `null` sans pièce. */
  readonly typeDocument: string | null;
  readonly soumisLe: string | null;
  readonly decideLe: string | null;
  readonly motifRefus: string | null;
}

/** Un prestataire qui n'a rien soumis n'a pas de dossier en base : il est « non soumis ». */
export function dossierNonSoumis(prestataireId: string): DossierKyc {
  return { prestataireId, statut: 'NOT_SUBMITTED', typeDocument: null, soumisLe: null, decideLe: null, motifRefus: null };
}

/** Seule une pièce en attente se valide ou se refuse (sinon 409). */
export function peutExaminer(dossier: DossierKyc): boolean {
  return dossier.statut === 'PENDING';
}

export type TonKyc = 'attente' | 'succes' | 'danger' | 'neutre';

export interface PresentationKyc {
  readonly libelle: string;
  readonly icone: string;
  readonly ton: TonKyc;
}

const PRESENTATIONS_KYC: Readonly<Record<StatutKyc, PresentationKyc>> = {
  NOT_SUBMITTED: { libelle: 'Non soumise', icone: 'remove_moderator', ton: 'neutre' },
  PENDING: { libelle: 'À examiner', icone: 'hourglass_top', ton: 'attente' },
  APPROVED: { libelle: 'Validée', icone: 'verified_user', ton: 'succes' },
  REJECTED: { libelle: 'Refusée', icone: 'gpp_bad', ton: 'danger' },
};

function estStatutKyc(statut: string): statut is StatutKyc {
  return (STATUTS_KYC as readonly string[]).includes(statut);
}

export function presentationKyc(statut: string): PresentationKyc {
  return estStatutKyc(statut) ? PRESENTATIONS_KYC[statut] : { libelle: statut, icone: 'help_outline', ton: 'neutre' };
}

const LIBELLES_TYPE_DOCUMENT: Readonly<Record<string, string>> = {
  JPEG: 'Photo JPEG',
  PNG: 'Image PNG',
  PDF: 'Document PDF',
};

export function libelleTypeDocument(type: string | null): string {
  if (type === null) {
    return 'Format inconnu';
  }
  return Object.prototype.hasOwnProperty.call(LIBELLES_TYPE_DOCUMENT, type) ? LIBELLES_TYPE_DOCUMENT[type] : type;
}

/** Pièce d'identité telle que le serveur la renvoie : son contenu et le type MIME qu'il annonce. */
export interface PieceIdentite {
  readonly contenu: Blob;
  readonly typeMime: string;
}

/**
 * Comment montrer une pièce : une image s'affiche dans la page (une balise `img` n'exécute aucun script, même d'une
 * image piégée) ; un PDF (qui peut porter du script) s'ouvre à part, dans la visionneuse du navigateur ; tout autre
 * format n'est pas affiché.
 */
export type AffichagePiece = 'image' | 'pdf' | 'non-pris-en-charge';

/** Type MIME sans paramètres ni majuscules (« Application/PDF; x=y » → « application/pdf »). */
export function typeMimeNormalise(typeMime: string): string {
  return typeMime.split(';')[0].trim().toLowerCase();
}

export function affichagePiece(typeMime: string): AffichagePiece {
  const type = typeMimeNormalise(typeMime);
  if (type === 'image/jpeg' || type === 'image/png') {
    return 'image';
  }
  return type === 'application/pdf' ? 'pdf' : 'non-pris-en-charge';
}

/** Décision d'un administrateur : une validation ne porte pas de motif, un refus en exige un. */
export type DecisionKyc =
  | { readonly statut: 'APPROVED' }
  | { readonly statut: 'REJECTED'; readonly motif: string };

/** Le motif est repris dans la notification au prestataire : 400 caractères au plus (`DossierKyc.MOTIF_LONGUEUR_MAX`). */
export const MOTIF_REFUS_LONGUEUR_MAX = 400;

export type ErreurMotif = 'obligatoire' | 'trop-long' | 'caractere-interdit';

/** Caractères de contrôle refusés par le serveur : tous sauf saut de ligne, retour chariot et tabulation. */
const CARACTERE_DE_CONTROLE_INTERDIT = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/;

export function erreurMotifRefus(motif: string): ErreurMotif | null {
  const net = motif.trim();
  if (net === '') {
    return 'obligatoire';
  }
  if (CARACTERE_DE_CONTROLE_INTERDIT.test(net)) {
    return 'caractere-interdit';
  }
  return net.length > MOTIF_REFUS_LONGUEUR_MAX ? 'trop-long' : null;
}

const MESSAGES_MOTIF: Readonly<Record<ErreurMotif, string>> = {
  'obligatoire': 'Indiquez le motif du refus : il est transmis au prestataire.',
  'trop-long': `Le motif ne doit pas dépasser ${MOTIF_REFUS_LONGUEUR_MAX} caractères.`,
  'caractere-interdit': 'Le motif contient des caractères non autorisés.',
};

export function messageErreurMotif(erreur: ErreurMotif): string {
  return MESSAGES_MOTIF[erreur];
}

export function validation(): DecisionKyc {
  return { statut: 'APPROVED' };
}

export function refus(motif: string): DecisionKyc {
  return { statut: 'REJECTED', motif: motif.trim() };
}
