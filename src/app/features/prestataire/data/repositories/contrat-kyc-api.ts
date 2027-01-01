import { instantServeur } from '../../../../shared/format/date-serveur';
import { estStatutKyc } from '../../../../shared/kyc/statut-kyc';
import { TypeDocumentKyc, estTypeDocumentKyc } from '../../../../shared/kyc/type-document-kyc';
import { DossierKyc } from '../../domain/models/verification.model';

/**
 * Décodage de `StatutKycResponse` (kartier-backend, `GET /prestataires/kyc` et réponse de `POST /prestataires/kyc/submit`).
 *
 * La réponse est validée plutôt que lue par transtypage : un dossier n'est jamais inventé ni complété par défaut. Un
 * statut ou un format inconnu, une date mal écrite, ou une combinaison que le serveur ne produit pas (`DossierKyc` du
 * backend : en attente sans date d'envoi, refusé sans motif…) lèvent une erreur : la page proposerait sinon un envoi que
 * le serveur refuserait, ou décrirait un état qui n'existe pas. Même règle que le client mobile (`DossierKycModel`).
 * Seule tolérance : un champ inconnu (ajouté plus tard au serveur) est ignoré.
 */
export function versDossierKyc(corps: unknown): DossierKyc {
  if (typeof corps !== 'object' || corps === null || Array.isArray(corps)) {
    throw illisible('objet JSON attendu');
  }
  const brut = corps as Readonly<Record<string, unknown>>;
  const statut = brut['statut'];
  if (typeof statut !== 'string' || !estStatutKyc(statut)) {
    throw illisible('statut inconnu');
  }
  const dossier: DossierKyc = {
    statut,
    typeDocument: typeDocument(brut['typeDocument']),
    soumisLe: date(brut['soumisLe'], 'date d’envoi'),
    decideLe: date(brut['decideLe'], 'date de décision'),
    motifRefus: texte(brut['motifRefus']),
  };
  verifierCoherence(dossier);
  return dossier;
}

function illisible(raison: string): Error {
  return new Error(`dossier KYC illisible : ${raison}`);
}

function absent(valeur: unknown): valeur is null | undefined {
  return valeur === null || valeur === undefined;
}

function typeDocument(valeur: unknown): TypeDocumentKyc | null {
  if (absent(valeur)) {
    return null;
  }
  if (typeof valeur !== 'string' || !estTypeDocumentKyc(valeur)) {
    throw illisible('format de pièce inconnu');
  }
  return valeur;
}

/** Date-heure du serveur, gardée telle quelle si elle est lisible (`instantServeur`). */
function date(valeur: unknown, champ: string): string | null {
  if (absent(valeur)) {
    return null;
  }
  if (typeof valeur !== 'string' || instantServeur(valeur) === null) {
    throw illisible(`${champ} illisible`);
  }
  return valeur;
}

function texte(valeur: unknown): string | null {
  if (absent(valeur)) {
    return null;
  }
  if (typeof valeur !== 'string') {
    throw illisible('motif texte attendu');
  }
  return valeur;
}

/**
 * Combinaisons produites par le serveur : rien soumis, rien d'autre ; une pièce envoyée a un format et une date
 * d'envoi ; seule une décision a une date de décision ; seul un refus a un motif, jamais blanc.
 */
function verifierCoherence(dossier: DossierKyc): void {
  const soumis = dossier.statut !== 'NOT_SUBMITTED';
  const decide = dossier.statut === 'APPROVED' || dossier.statut === 'REJECTED';
  const refuse = dossier.statut === 'REJECTED';
  if ((dossier.typeDocument !== null) !== soumis) {
    throw illisible(`${dossier.statut} ${soumis ? 'sans' : 'avec un'} format de pièce`);
  }
  if ((dossier.soumisLe !== null) !== soumis) {
    throw illisible(`${dossier.statut} ${soumis ? 'sans' : 'avec une'} date d’envoi`);
  }
  if ((dossier.decideLe !== null) !== decide) {
    throw illisible(`${dossier.statut} ${decide ? 'sans' : 'avec une'} date de décision`);
  }
  if ((dossier.motifRefus !== null) !== refuse) {
    throw illisible(`${dossier.statut} ${refuse ? 'sans' : 'avec un'} motif de refus`);
  }
  if (dossier.motifRefus !== null && dossier.motifRefus.trim() === '') {
    throw illisible('refus avec un motif vide');
  }
}
