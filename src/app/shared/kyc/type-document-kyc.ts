/**
 * Formats acceptés pour une pièce d'identité, reconnus à leurs octets : kartier-backend `TypeDocumentKyc` (#8). Le nom
 * du fichier et le type annoncé ne sont jamais consultés (un exécutable renommé en `.jpg` reste un exécutable). Le
 * serveur reste l'autorité : ce contrôle évite seulement d'envoyer un fichier qu'il refuserait (400).
 */
export const TYPES_DOCUMENT_KYC = ['JPEG', 'PNG', 'PDF'] as const;
export type TypeDocumentKyc = (typeof TYPES_DOCUMENT_KYC)[number];

interface DescriptionFormat {
  readonly typeMime: string;
  readonly extension: string;
  /** Octets exigés dès le premier octet du contenu. */
  readonly signature: readonly number[];
}

const FORMATS: Readonly<Record<TypeDocumentKyc, DescriptionFormat>> = {
  JPEG: { typeMime: 'image/jpeg', extension: 'jpg', signature: [0xff, 0xd8, 0xff] },
  PNG: { typeMime: 'image/png', extension: 'png', signature: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  // « %PDF- » : la norme tolère un en-tête jusqu'au 1024e octet, le serveur l'exige en tête.
  PDF: { typeMime: 'application/pdf', extension: 'pdf', signature: [0x25, 0x50, 0x44, 0x46, 0x2d] },
};

export function estTypeDocumentKyc(type: string): type is TypeDocumentKyc {
  return (TYPES_DOCUMENT_KYC as readonly string[]).includes(type);
}

export function typeMimeDocument(type: TypeDocumentKyc): string {
  return FORMATS[type].typeMime;
}

/** Extension sans point. */
export function extensionDocument(type: TypeDocumentKyc): string {
  return FORMATS[type].extension;
}

/** Le format dont le contenu porte la signature, ou `null` si aucun format accepté ne correspond. */
export function typeDocumentDepuisSignature(tete: Uint8Array): TypeDocumentKyc | null {
  return TYPES_DOCUMENT_KYC.find((type) => commencePar(tete, FORMATS[type].signature)) ?? null;
}

function commencePar(contenu: Uint8Array, signature: readonly number[]): boolean {
  return contenu.length >= signature.length && signature.every((octet, i) => contenu[i] === octet);
}
