import { jahreswerte, werte } from '../data/werte';
import type { Ergebnis } from './rente';

/**
 * Alter in Monaten, ab dem der spätere Rentenbeginn in der Summe mehr Rente gebracht hat.
 * Gerechnet mit Bruttorenten in heutigen Werten.
 */
export function gleichstand(frueh: Ergebnis, spaet: Ergebnis): number | null {
  const mehr = spaet.brutto - frueh.brutto;
  if (spaet.alter <= frueh.alter || mehr <= 0) return null;
  return Math.ceil(spaet.alter + (frueh.brutto * (spaet.alter - frueh.alter)) / mehr);
}

/** Einmalzahlung, die einen Abschlag vollständig ausgleicht (§ 187a SGB VI). */
export function ausgleichszahlung(e: Ergebnis, heute: number): number {
  const { faktor } = e.zugang;
  if (faktor >= 1) return 0;
  const w = jahreswerte(heute);
  const fehlendePunkte = e.punkte * (1 - faktor);
  return (fehlendePunkte * w.durchschnittsentgelt * w.beitragssatzRente) / faktor;
}

const imMonat = (proJahr: number) => (1 + proJahr) ** (1 / 12) - 1;

/** Heutige Kaufkraft eines Betrags, der erst in einigen Monaten fließt. */
export const inHeutigemGeld = (betrag: number, monate: number) =>
  betrag / (1 + werte.inflation) ** (monate / 12);

export interface Sparziel {
  /** Was im Monat neben den Renten fehlt, in heutigem Geld. */
  bedarf: number;
  monateBisRente: number;
  /** Alter beim Rentenbeginn in Monaten. */
  alter: number;
  /** Alter in Jahren, bis zu dem das Geld reichen soll. */
  reichtBis: number;
  /** Jährliche Rendite nach Kosten und Steuern, vor Inflation. */
  rendite: number;
  /** Was heute schon für die Rente zurückgelegt ist. */
  erspartes: number;
}

export interface Sparplan {
  /** Monatliche Auszahlung aus dem vorhandenen Ersparten, in heutigem Geld. */
  ausErspartem: number;
  luecke: number;
  /** Zusätzlich nötiges Kapital zum Rentenbeginn in heutigem Geld. */
  kapital: number;
  /** Dasselbe Kapital als Betrag, der dann auf dem Konto stehen muss. */
  kapitalSpaeter: number;
}

/** Lücke und Kapital. Die Auszahlung steigt mit der Inflation und kommt am Monatsanfang. */
export function sparplan(z: Sparziel): Sparplan {
  const real = imMonat((1 + z.rendite) / (1 + werte.inflation) - 1);
  const monate = Math.max(1, z.reichtBis * 12 - z.alter);
  const jeEuro = Math.abs(real) < 1e-9 ? monate : ((1 - (1 + real) ** -monate) / real) * (1 + real);
  const bis = Math.max(0, z.monateBisRente);
  const vorhanden = (z.erspartes * (1 + real) ** bis) / jeEuro;
  const bedarf = Math.max(0, z.bedarf);
  const ausErspartem = Math.min(bedarf, vorhanden);
  const luecke = bedarf - ausErspartem;
  const kapital = luecke * jeEuro;
  return {
    ausErspartem,
    luecke,
    kapital,
    kapitalSpaeter: kapital * (1 + werte.inflation) ** (bis / 12),
  };
}

/**
 * Sparrate am Monatsende, mit der `ziel` zum Rentenbeginn erreicht ist.
 * `warten` verschiebt den Start, `steigt` erhöht die Rate jedes Jahr um diesen Anteil.
 */
export function sparrate(
  ziel: number,
  monateBisRente: number,
  rendite: number,
  { warten = 0, steigt = 0 } = {},
): number | null {
  const monate = monateBisRente - warten;
  if (monate <= 0) return null;
  const i = imMonat(rendite);
  let endwertJeEuro = 0;
  for (let k = 0; k < monate; k++) {
    endwertJeEuro += (1 + steigt) ** Math.floor(k / 12) * (1 + i) ** (monate - 1 - k);
  }
  return ziel / endwertJeEuro;
}
