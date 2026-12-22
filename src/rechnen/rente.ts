import { jahreswerte, jahrVon, monat, rentenwert, werte } from '../data/werte';
import { nettorente, type Netto } from './abgaben';
import {
  FRUEHESTENS_LANGJAEHRIG,
  SPAETESTENS,
  grenzeNach45Jahren,
  grenzeSchwerbehindert,
  regelaltersgrenze,
} from './altersgrenzen';
import type { Angaben, Zugang } from './typen';

export const ABSCHLAG_PRO_MONAT = 0.003;
export const ZUSCHLAG_PRO_MONAT = 0.005;
/** 36 Monate mit je 0,0833 Entgeltpunkten (§ 70 Abs. 2 SGB VI). */
export const PUNKTE_JE_KIND = 36 * 0.0833;
/** Kinderberücksichtigungszeiten zählen bis zum zehnten Geburtstag für die Wartezeit. */
const ERZIEHUNG_ZAEHLT_BIS = 10;

export const geburt = (a: Angaben) => monat(a.geburtsjahr, a.geburtsmonat);

/** Die Rente beginnt am Ersten des Monats, der auf den Geburtstag folgt. */
export const rentenbeginn = (a: Angaben, alter: number) => geburt(a) + alter + 1;

// Ohne genauen Monat rechnen wir den Berufsstart ab der Jahresmitte.
const berufsstart = (a: Angaben) => monat(a.berufsstart, 7);

export function versicherungsjahre(a: Angaben, bis: number): number {
  const angerechnet = a.kinder > 0 && a.erziehung ? Math.min(a.luecken, ERZIEHUNG_ZAEHLT_BIS) : 0;
  return Math.max(0, (bis - berufsstart(a)) / 12 - a.luecken + angerechnet);
}

/** Günstigster Weg in die Altersrente mit diesem Alter, oder `null`, wenn keiner offensteht. */
export function zugang(a: Angaben, alter: number): Zugang | null {
  const jahre = versicherungsjahre(a, rentenbeginn(a, alter));
  const regel = regelaltersgrenze(a.geburtsjahr);
  if (alter >= regel) {
    return jahre >= 5 ? { weg: 'regel', faktor: 1 + ZUSCHLAG_PRO_MONAT * (alter - regel) } : null;
  }
  const wege: Zugang[] = [];
  if (jahre >= 45 && alter >= grenzeNach45Jahren(a.geburtsjahr)) {
    wege.push({ weg: 'besonders-langjaehrig', faktor: 1 });
  }
  const schwer = grenzeSchwerbehindert(a.geburtsjahr);
  if (a.schwerbehindert && jahre >= 35 && alter >= schwer - 36) {
    wege.push({
      weg: 'schwerbehindert',
      faktor: 1 - ABSCHLAG_PRO_MONAT * Math.max(0, schwer - alter),
    });
  }
  if (jahre >= 35 && alter >= FRUEHESTENS_LANGJAEHRIG) {
    wege.push({ weg: 'langjaehrig', faktor: 1 - ABSCHLAG_PRO_MONAT * (regel - alter) });
  }
  return wege.sort((x, y) => y.faktor - x.faktor)[0] ?? null;
}

/** Frühestes Alter, das ab heute noch möglich ist. */
export function fruehestesAlter(a: Angaben, heute: number): number | null {
  const ab = Math.max(60 * 12, heute - geburt(a));
  for (let alter = ab; alter <= SPAETESTENS; alter++) if (zugang(a, alter)) return alter;
  return null;
}

export function abschlagsfreiesAlter(a: Angaben, heute: number): number | null {
  const ab = fruehestesAlter(a, heute);
  if (ab === null) return null;
  for (let alter = ab; alter <= SPAETESTENS; alter++) {
    if ((zugang(a, alter)?.faktor ?? 0) >= 1) return alter;
  }
  return null;
}

export function punkteProJahr(bruttoJahr: number, heute: number): number {
  const w = jahreswerte(heute);
  return Math.min(bruttoJahr, w.beitragsbemessungRente) / w.durchschnittsentgelt;
}

/** Punkte bis heute: aus der Renteninformation oder mit dem heutigen Gehalt zurückgerechnet. */
export function punkteBisHeute(a: Angaben, heute: number): number {
  if (a.punkte !== null) return a.punkte;
  const jahre = Math.max(0, (heute - berufsstart(a)) / 12 - a.luecken);
  const kinder = a.erziehung ? a.kinder * PUNKTE_JE_KIND : 0;
  return jahre * punkteProJahr(a.bruttoJahr, heute) + kinder;
}

export interface Ergebnis extends Netto {
  alter: number;
  beginn: number;
  zugang: Zugang;
  punkteHeute: number;
  punkte: number;
  rentenwert: number;
  /** Bruttorente im Jahr des Rentenbeginns, wenn die Renten wie vorausberechnet steigen. */
  bruttoSpaeter: number;
}

export function berechne(
  a: Angaben,
  alter: number,
  heute: number,
  /** Künftiges Gehalt im Verhältnis zu heute, etwa 0,8 für Teilzeit. */
  gehaltsfaktor = 1,
): Ergebnis | null {
  const z = zugang(a, alter);
  if (!z) return null;
  const beginn = rentenbeginn(a, alter);
  const jahre = Math.max(0, beginn - heute) / 12;
  const punkteHeute = punkteBisHeute(a, heute);
  const punkte = punkteHeute + jahre * punkteProJahr(a.bruttoJahr * gehaltsfaktor, heute);
  const rw = rentenwert(heute);
  const brutto = punkte * z.faktor * rw;
  return {
    ...nettorente(brutto, jahrVon(beginn), a.kinder === 0, jahreswerte(heute)),
    alter,
    beginn,
    zugang: z,
    punkteHeute,
    punkte,
    rentenwert: rw,
    bruttoSpaeter: brutto * (1 + werte.rentensteigerung.proJahr) ** jahre,
  };
}
