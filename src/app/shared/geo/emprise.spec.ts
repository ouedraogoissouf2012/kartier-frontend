import { KM_PAR_DEGRE, empriseDeZones } from './emprise';

describe('Emprise de zones circulaires', () => {
  it('aucune zone : aucune emprise', () => {
    expect(empriseDeZones([])).toBeNull();
  });

  it('une zone à l’équateur : le centre plus ou moins le rayon, converti en degrés', () => {
    const emprise = empriseDeZones([{ centre: { latitude: 0, longitude: 10 }, rayonKm: KM_PAR_DEGRE }])!;
    expect(emprise.sud).toBeCloseTo(-1, 9);
    expect(emprise.nord).toBeCloseTo(1, 9);
    expect(emprise.ouest).toBeCloseTo(9, 9);
    expect(emprise.est).toBeCloseTo(11, 9);
  });

  it('loin de l’équateur, un degré de longitude est plus court : l’emprise s’élargit en longitude', () => {
    const emprise = empriseDeZones([{ centre: { latitude: 60, longitude: 0 }, rayonKm: KM_PAR_DEGRE }])!;
    expect(emprise.nord - emprise.sud).toBeCloseTo(2, 9);
    expect(emprise.est - emprise.ouest).toBeCloseTo(4, 6); // cos 60° = 1/2
  });

  it('plusieurs zones : la plus petite emprise qui les contient toutes, rayons compris', () => {
    const emprise = empriseDeZones([
      { centre: { latitude: 5.395, longitude: -3.989 }, rayonKm: 2 },
      { centre: { latitude: 5.3, longitude: -4.02 }, rayonKm: 0.5 },
      { centre: { latitude: 5.37, longitude: -3.9 }, rayonKm: 1 },
    ])!;
    const degres = (km: number): number => km / KM_PAR_DEGRE;
    expect(emprise.nord).toBeCloseTo(5.395 + degres(2), 9);
    expect(emprise.sud).toBeCloseTo(5.3 - degres(0.5), 9);
    expect(emprise.est).toBeCloseTo(-3.9 + degres(1) / Math.cos((5.37 * Math.PI) / 180), 9);
    expect(emprise.ouest).toBeCloseTo(-4.02 - degres(0.5) / Math.cos((5.3 * Math.PI) / 180), 9);
  });

  it('reste bornée aux pôles (latitude dans [−90, 90], jamais de longitude infinie)', () => {
    const emprise = empriseDeZones([{ centre: { latitude: 89.99, longitude: 0 }, rayonKm: 50 }])!;
    expect(emprise.nord).toBe(90);
    expect(Number.isFinite(emprise.est)).toBeTrue();
    expect(Number.isFinite(emprise.ouest)).toBeTrue();
  });

  it('utilise le rayon terrestre moyen du backend (6 371 km), comme le rattachement des demandes', () => {
    expect(KM_PAR_DEGRE).toBeCloseTo((6371 * Math.PI) / 180, 9);
  });
});
