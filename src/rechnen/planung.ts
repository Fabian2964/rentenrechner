import { jahreswerte } from '../data/werte';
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

export const REICHT_BIS = 90;

/**
 * Monatliche Sparrate, die eine Lücke vom Rentenbeginn bis zum 90. Geburtstag schließt.
 * `rendite` ist die jährliche Rendite nach Abzug der Inflation.
 */
export function sparrate(
  luecke: number,
  monateBisRente: number,
  alter: number,
  rendite: number,
): { kapital: number; rate: number | null } {
  const i = (1 + rendite) ** (1 / 12) - 1;
  const auszahlung = Math.max(0, REICHT_BIS * 12 - alter);
  const kapital = luecke * (i === 0 ? auszahlung : (1 - (1 + i) ** -auszahlung) / i);
  if (monateBisRente <= 0) return { kapital, rate: null };
  const endwert = i === 0 ? monateBisRente : ((1 + i) ** monateBisRente - 1) / i;
  return { kapital, rate: kapital / endwert };
}
