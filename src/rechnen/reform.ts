/**
 * Geplante Rentenreform, Stand Dezember 2026. Nicht beschlossen.
 * Grundlage: Referentenentwurf des Bundesarbeitsministeriums vom 27. November 2026 und
 * Koalitionskompromiss vom Dezember 2026. Zwischenwerte sind linear geschätzt.
 */
import { jahrVon, monat } from '../data/werte';
import { grenzeSchwerbehindert, regelaltersgrenze } from './altersgrenzen';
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

/**
 * Ab Jahrgang 1968 folgt die Regelaltersgrenze der Lebenserwartung. Der Entwurf beginnt beim
 * Jahrgang 1967 mit null (§ 35 Abs. 3 neu). Das Ministerium erwartet etwa sechs Monate je
 * Jahrzehnt, also 0,6 Monate je Jahrgang. Die echten Werte hängen von künftigen Sterbetafeln ab.
 */
export function regelaltersgrenzeReform(a: Angaben): number {
  return regelaltersgrenze(a.geburtsjahr) + Math.max(0, Math.round(0.6 * (a.geburtsjahr - 1967)));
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
  if (jahre < 35) return null;

  const wege: number[] = [];
  const schwer = a.geburtsjahr >= 1970 ? regel - 24 : grenzeSchwerbehindert(a.geburtsjahr);
  if (a.schwerbehindert && alter >= schwer - 36) {
    wege.push(1 - ABSCHLAG_PRO_MONAT * Math.max(0, schwer - alter));
  }
  const fruehestens =
    a.geburtsjahr >= 1968 ? 64 * 12 + regel - regelaltersgrenze(a.geburtsjahr) : 63 * 12;
  const satz = geburt(a) >= monat(1965, 7) ? ABSCHLAG_REFORM : ABSCHLAG_PRO_MONAT;
  if (alter >= fruehestens) wege.push(1 - satz * (regel - alter));
  return wege.length ? Math.max(...wege) : null;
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
