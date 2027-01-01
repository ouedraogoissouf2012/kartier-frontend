import {
  TYPES_DOCUMENT_KYC,
  estTypeDocumentKyc,
  extensionDocument,
  typeDocumentDepuisSignature,
  typeMimeDocument,
} from './type-document-kyc';

const octets = (...valeurs: number[]): Uint8Array => Uint8Array.from(valeurs);
const ascii = (texte: string): Uint8Array => Uint8Array.from([...texte].map((c) => c.charCodeAt(0)));

describe('Format d’une pièce d’identité (kartier-backend TypeDocumentKyc)', () => {
  it('connaît les trois formats acceptés par le serveur', () => {
    expect(TYPES_DOCUMENT_KYC).toEqual(['JPEG', 'PNG', 'PDF']);
    expect(estTypeDocumentKyc('PDF')).toBeTrue();
    expect(estTypeDocumentKyc('GIF')).toBeFalse();
    expect(estTypeDocumentKyc('jpeg')).toBeFalse();
  });

  it('donne le type MIME et l’extension de chaque format, comme le serveur', () => {
    expect(TYPES_DOCUMENT_KYC.map(typeMimeDocument)).toEqual(['image/jpeg', 'image/png', 'application/pdf']);
    expect(TYPES_DOCUMENT_KYC.map(extensionDocument)).toEqual(['jpg', 'png', 'pdf']);
  });

  describe('reconnaissance aux octets (jamais au nom ni au type annoncé)', () => {
    it('reconnaît un JPEG à FF D8 FF, dès le premier octet', () => {
      expect(typeDocumentDepuisSignature(octets(0xff, 0xd8, 0xff, 0xe0, 0x00))).toBe('JPEG');
      expect(typeDocumentDepuisSignature(octets(0xff, 0xd8, 0xff))).toBe('JPEG');
      expect(typeDocumentDepuisSignature(octets(0xff, 0xd8, 0xfe))).toBeNull();
      expect(typeDocumentDepuisSignature(octets(0xff, 0xd8))).toBeNull();
    });

    it('reconnaît un PNG à ses 8 octets de signature, tous exigés', () => {
      const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
      expect(typeDocumentDepuisSignature(octets(...png, 0, 0, 0, 13))).toBe('PNG');
      expect(typeDocumentDepuisSignature(octets(...png))).toBe('PNG');
      expect(typeDocumentDepuisSignature(octets(...png.slice(0, 7)))).toBeNull();
      expect(typeDocumentDepuisSignature(octets(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x00))).toBeNull();
    });

    it('reconnaît un PDF à « %PDF- » en tête seulement', () => {
      expect(typeDocumentDepuisSignature(ascii('%PDF-1.7\n'))).toBe('PDF');
      expect(typeDocumentDepuisSignature(ascii('%PDF-'))).toBe('PDF');
      expect(typeDocumentDepuisSignature(ascii('%PDF'))).toBeNull();
      expect(typeDocumentDepuisSignature(ascii('\n%PDF-1.7'))).toBeNull();
    });

    it('refuse tout autre contenu : GIF, WebP, SVG, HTML, exécutable, vide', () => {
      expect(typeDocumentDepuisSignature(ascii('GIF89a'))).toBeNull();
      expect(typeDocumentDepuisSignature(ascii('RIFF\u0000\u0000\u0000\u0000WEBPVP8 '))).toBeNull();
      expect(typeDocumentDepuisSignature(ascii('<svg xmlns="http://www.w3.org/2000/svg">'))).toBeNull();
      expect(typeDocumentDepuisSignature(ascii('<!doctype html>'))).toBeNull();
      expect(typeDocumentDepuisSignature(ascii('MZ\u0090\u0000'))).toBeNull();
      expect(typeDocumentDepuisSignature(new Uint8Array(0))).toBeNull();
    });
  });
});
