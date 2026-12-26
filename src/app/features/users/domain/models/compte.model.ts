/**
 * Compte utilisateur vu par l'administration (`UserAdminResponse`, `GET /admin/users`) et ce que l'administrateur
 * peut y changer. Le serveur reste l'autorité : ces règles décident seulement des actions proposées.
 */
export const ROLES_COMPTE = ['CLIENT', 'PRESTATAIRE', 'ADMIN'] as const;
export type RoleCompte = (typeof ROLES_COMPTE)[number];

export interface Compte {
  readonly id: string;
  readonly nom: string;
  readonly email: string;
  readonly telephone: string | null;
  /** Rôle du backend ; un rôle inconnu (ajouté au backend avant le frontend) reste affiché tel quel. */
  readonly role: string;
  readonly actif: boolean;
  /**
   * Badge « vérifié » accordé par l'administration : montré aux clients dans la recherche et compté dans le Trust
   * Score. Distinct de la vérification de la pièce d'identité (KYC), que le backend ne relie pas encore (#38).
   */
  readonly verifie: boolean;
  /** Date d'inscription (`LocalDateTime` sans fuseau) ; `null` si le serveur ne la donne pas. */
  readonly createdAt: string | null;
}

export function estRoleConnu(role: string): role is RoleCompte {
  return (ROLES_COMPTE as readonly string[]).includes(role);
}

/** Couleur de la puce d'un rôle. */
export type TonRole = 'client' | 'prestataire' | 'admin' | 'neutre';

export interface PresentationRole {
  readonly libelle: string;
  readonly ton: TonRole;
}

const PRESENTATIONS_ROLE: Readonly<Record<RoleCompte, PresentationRole>> = {
  CLIENT: { libelle: 'Client', ton: 'client' },
  PRESTATAIRE: { libelle: 'Prestataire', ton: 'prestataire' },
  ADMIN: { libelle: 'Administrateur', ton: 'admin' },
};

export function presentationRole(role: string): PresentationRole {
  return estRoleConnu(role) ? PRESENTATIONS_ROLE[role] : { libelle: role, ton: 'neutre' };
}

export function libelleRole(role: string): string {
  return presentationRole(role).libelle;
}

export function estPrestataire(compte: Compte): boolean {
  return compte.role === 'PRESTATAIRE';
}

/** Le serveur refuse de modifier l'activation d'un administrateur (`ToggleUserActifService`). */
export function peutBasculerActivation(compte: Compte): boolean {
  return compte.role !== 'ADMIN';
}

/**
 * Le badge « vérifié » est un signal de confiance des prestataires (recherche, Trust Score). Le serveur l'accepte
 * pour tout rôle ; l'administration ne le propose qu'aux prestataires.
 */
export function peutBasculerVerification(compte: Compte): boolean {
  return estPrestataire(compte);
}
