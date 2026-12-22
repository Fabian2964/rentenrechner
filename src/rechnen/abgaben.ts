import { werte, type Jahreswerte } from '../data/werte';

/** Steuerpflichtiger Teil der Rente nach dem Jahr des Rentenbeginns (§ 22 EStG). */
export const besteuerungsanteil = (rentenbeginn: number) =>
  Math.min(1, Math.max(0.825, 0.825 + 0.005 * (rentenbeginn - 2023)));

/** Einkommensteuer pro Jahr nach dem Grundtarif (§ 32a EStG). */
export function einkommensteuer(zuVersteuern: number): number {
  const t = werte.steuertarif;
  const x = Math.floor(Math.max(0, zuVersteuern));
  if (x <= t.grundfreibetrag) return 0;
  if (x <= t.zone2Bis) {
    const y = (x - t.grundfreibetrag) / 10_000;
    return Math.floor((t.zone2[0]! * y + t.zone2[1]!) * y);
  }
  if (x <= t.zone3Bis) {
    const z = (x - t.zone2Bis) / 10_000;
    return Math.floor((t.zone3[0]! * z + t.zone3[1]!) * z + t.zone3[2]!);
  }
  const [satz, abzug] = x <= t.zone4Bis ? t.zone4 : t.zone5;
  return Math.floor(satz! * x - abzug!);
}

export interface Netto {
  brutto: number;
  krankenkasse: number;
  pflege: number;
  steuer: number;
  netto: number;
}

const WERBUNGSKOSTEN_PAUSCHALE = 102;
const ARBEITNEHMER_PAUSCHALE = 1230;
const SONDERAUSGABEN_PAUSCHALE = 36;

/**
 * Monatliche Nettorente. Annahmen: gesetzlich pflichtversichert, alleinstehend,
 * keine weiteren Einkünfte, keine Kirchensteuer.
 */
export function nettorente(
  brutto: number,
  rentenbeginn: number,
  kinderlos: boolean,
  w: Jahreswerte,
): Netto {
  const basis = Math.min(brutto, w.beitragsbemessungKrankenkasseMonat);
  const krankenkasse = (basis * (w.krankenkasseAllgemein + w.krankenkasseZusatz)) / 2;
  const pflege = basis * (w.pflege + (kinderlos ? w.pflegeZuschlagKinderlos : 0));
  const zuVersteuern =
    12 * brutto * besteuerungsanteil(rentenbeginn) -
    WERBUNGSKOSTEN_PAUSCHALE -
    SONDERAUSGABEN_PAUSCHALE -
    12 * (krankenkasse + pflege);
  const steuer = einkommensteuer(zuVersteuern) / 12;
  return { brutto, krankenkasse, pflege, steuer, netto: brutto - krankenkasse - pflege - steuer };
}

/** Solidaritätszuschlag pro Jahr (§§ 3 und 4 SolZG), mit gleitendem Einstieg. */
export function solidaritaetszuschlag(steuer: number): number {
  const s = werte.solidaritaetszuschlag;
  return Math.min(steuer * s.satz, Math.max(0, steuer - s.freigrenze) * s.milderung);
}

/**
 * Monatliches Nettogehalt nach dem Lohnsteuerverfahren (§ 39b EStG), verteilt auf zwölf Monate.
 * Annahmen: Steuerklasse I, gesetzlich versichert, keine Kirchensteuer.
 */
export function nettogehalt(bruttoJahr: number, kinderlos: boolean, w: Jahreswerte): number {
  const basisRente = Math.min(bruttoJahr, w.beitragsbemessungRente);
  const basisKasse = Math.min(bruttoJahr, 12 * w.beitragsbemessungKrankenkasseMonat);
  const rente = (basisRente * w.beitragssatzRente) / 2;
  const arbeitslosen = (basisRente * w.arbeitslosenversicherung) / 2;
  const kasse = (basisKasse * (w.krankenkasseAllgemein + w.krankenkasseZusatz)) / 2;
  const pflege = basisKasse * (w.pflege / 2 + (kinderlos ? w.pflegeZuschlagKinderlos : 0));
  // Für die Steuer zählt der ermäßigte Kassenbeitrag, die Arbeitslosenversicherung nur bis 1.900 €.
  const kasseSteuer = (basisKasse * (w.krankenkasseErmaessigt + w.krankenkasseZusatz)) / 2;
  const vorsorge =
    rente + Math.max(kasseSteuer + pflege, Math.min(1900, kasseSteuer + pflege + arbeitslosen));
  const steuer = einkommensteuer(
    bruttoJahr - ARBEITNEHMER_PAUSCHALE - SONDERAUSGABEN_PAUSCHALE - vorsorge,
  );
  const abzuege = rente + arbeitslosen + kasse + pflege + steuer + solidaritaetszuschlag(steuer);
  return (bruttoJahr - abzuege) / 12;
}
