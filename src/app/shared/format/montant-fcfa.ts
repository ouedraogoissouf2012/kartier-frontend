const FORMAT_FCFA = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/**
 * Montant en francs CFA, mis en forme à la française (« 5 000 F CFA »), sans décimales. Les espaces sont insécables :
 * le montant et sa devise ne sont jamais coupés en fin de ligne.
 */
export function formaterFcfa(montant: number): string {
  return `${FORMAT_FCFA.format(montant)}\u00A0F\u00A0CFA`;
}

/** Tarif horaire d'un service ; sans tarif, le prix se discute entre le client et le prestataire. */
export function libelleTarif(tarif: number | null): string {
  return tarif === null ? '\u00C0 discuter' : `${formaterFcfa(tarif)}\u00A0/\u00A0h`;
}
