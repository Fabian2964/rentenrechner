/**
 * Geplante Rentenreform, Stand Dezember 2026. Nicht beschlossen.
 * Grundlage: Faktenpapier des Bundesarbeitsministeriums vom 27. November 2026 und
 * Koalitionskompromiss vom Dezember 2026. Zwischenwerte sind linear geschätzt.
 */
import { jahrVon, monat } from '../data/werte';
import { regelaltersgrenze } from './altersgrenzen';
import {
  ABSCHLAG_PRO_MONAT,
  ZUSCHLAG_PRO_MONAT,
  geburt,
  rentenbeginn,
  versicherungsjahre,
  type Ergebnis,
} from './rente';
import type { Angaben } from './typen';

const ABSCHLAG_REFORM = 0.004;

/** Ab 2032 steigt die Regelaltersgrenze um etwa sechs Monate in zehn Jahren. */
export function regelaltersgrenzeReform(a: Angaben): number {
  const heute = regelaltersgrenze(a.geburtsjahr);
  const jahr = jahrVon(rentenbeginn(a, heute));
  return heute + Math.max(0, Math.round((6 * (jahr - 2032)) / 10));
}

/** Vorsprung nach 45 Jahren: 24 Monate, 2035 noch 18, ab 2047 zwölf. */
export function vorsprung45(jahr: number): number {
  if (jahr <= 2029) return 24;
  if (jahr <= 2035) return Math.round(24 - (6 * (jahr - 2029)) / 6);
  if (jahr <= 2047) return Math.round(18 - (6 * (jahr - 2035)) / 12);
  return 12;
}

/** Zugangsfaktor nach den Plänen, oder `null`, wenn dieser Beginn dann nicht mehr möglich wäre. */
export function faktorReform(a: Angaben, alter: number): number | null {
  const regel = regelaltersgrenzeReform(a);
  if (alter >= regel) return 1 + ZUSCHLAG_PRO_MONAT * (alter - regel);
  const beginn = rentenbeginn(a, alter);
  const jahre = versicherungsjahre(a, beginn);
  if (jahre >= 45 && alter >= regel - vorsprung45(jahrVon(beginn))) return 1;
  const fruehestens =
    a.geburtsjahr >= 1968 ? 64 * 12 + regel - regelaltersgrenze(a.geburtsjahr) : 63 * 12;
  if (jahre < 35 || alter < fruehestens) return null;
  const satz = geburt(a) >= monat(1965, 7) ? ABSCHLAG_REFORM : ABSCHLAG_PRO_MONAT;
  return 1 - satz * (regel - alter);
}

export interface Reformvergleich {
  regelaltersgrenze: number;
  /** Bruttorente nach den Plänen, `null` wenn der gewählte Beginn entfiele. */
  brutto: number | null;
  differenz: number;
}

export function reformvergleich(a: Angaben, e: Ergebnis): Reformvergleich {
  const faktor = faktorReform(a, e.alter);
  const brutto = faktor === null ? null : e.punkte * faktor * e.rentenwert;
  return {
    regelaltersgrenze: regelaltersgrenzeReform(a),
    brutto,
    differenz: brutto === null ? 0 : brutto - e.brutto,
  };
}
