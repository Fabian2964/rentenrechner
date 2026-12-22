import { describe, expect, it } from 'vitest';
import { jahreswerte, monat, rentenwert, werteVeraltet } from '../src/data/werte';
import { besteuerungsanteil, einkommensteuer, nettorente } from '../src/rechnen/abgaben';
import {
  grenzeNach45Jahren,
  grenzeSchwerbehindert,
  regelaltersgrenze,
} from '../src/rechnen/altersgrenzen';
import { ausgleichszahlung, gleichstand, sparrate } from '../src/rechnen/planung';
import { faktorReform, regelaltersgrenzeReform, vorsprung45 } from '../src/rechnen/reform';
import {
  berechne,
  fruehestesAlter,
  punkteBisHeute,
  punkteProJahr,
  rentenbeginn,
  zugang,
} from '../src/rechnen/rente';
import type { Angaben } from '../src/rechnen/typen';

const heute = monat(2027, 1);
const J = (jahre: number, monate = 0) => jahre * 12 + monate;
const person = (x: Partial<Angaben> = {}): Angaben => ({
  vorname: '',
  geburtsjahr: 1980,
  geburtsmonat: 3,
  berufsstart: 2000,
  luecken: 0,
  bruttoJahr: 53452,
  bruttoFrueher: 53452,
  punkte: 25,
  kinder: 1,
  erziehung: false,
  schwerbehindert: false,
  ...x,
});

describe('Rechengrößen', () => {
  it('wechselt zum Jahreswechsel und fällt sonst auf den jüngsten Stand zurück', () => {
    expect(jahreswerte(monat(2026, 12)).durchschnittsentgelt).toBe(51944);
    expect(jahreswerte(monat(2027, 1)).durchschnittsentgelt).toBe(53452);
    expect(jahreswerte(monat(2031, 1)).durchschnittsentgelt).toBe(53452);
    expect(rentenwert(heute)).toBe(42.52);
  });
  it('meldet einen verstrichenen Prüftermin', () => {
    expect(werteVeraltet(new Date('2026-12-22'))).toBe(false);
    expect(werteVeraltet(new Date('2027-07-02'))).toBe(true);
  });
});

describe('Altersgrenzen nach Gesetz', () => {
  it.each([
    [1957, J(65, 11)],
    [1958, J(66)],
    [1962, J(66, 8)],
    [1963, J(66, 10)],
    [1964, J(67)],
    [1990, J(67)],
  ])('Regelaltersgrenze %i', (jahr, soll) => expect(regelaltersgrenze(jahr)).toBe(soll));
  it.each([
    [1957, J(63, 10)],
    [1958, J(64)],
    [1963, J(64, 10)],
    [1964, J(65)],
  ])('45 Jahre, Jahrgang %i', (jahr, soll) => expect(grenzeNach45Jahren(jahr)).toBe(soll));
  it.each([
    [1957, J(63, 11)],
    [1958, J(64)],
    [1961, J(64, 6)],
    [1964, J(65)],
  ])('Schwerbehinderung, Jahrgang %i', (jahr, soll) =>
    expect(grenzeSchwerbehindert(jahr)).toBe(soll),
  );
});

describe('Weg in die Rente', () => {
  it('kürzt Jahrgang 1964 mit 63 um 14,4 Prozent, wie von der Rentenversicherung angegeben', () => {
    const a = person({ geburtsjahr: 1964, berufsstart: 1988 });
    expect(zugang(a, J(63))).toEqual({ weg: 'langjaehrig', faktor: expect.closeTo(0.856, 6) });
  });
  it('ist nach 45 Jahren mit 65 abschlagsfrei, mit 64 aber nicht', () => {
    const a = person({ geburtsjahr: 1970, berufsstart: 1988 });
    expect(zugang(a, J(65))).toEqual({ weg: 'besonders-langjaehrig', faktor: 1 });
    expect(zugang(a, J(64))?.faktor).toBeCloseTo(0.892, 6);
  });
  it('lässt ohne 35 Jahre erst zur Regelaltersgrenze zu', () => {
    expect(fruehestesAlter(person({ berufsstart: 2013 }), heute)).toBe(J(67));
  });
  it('kennt die fünfjährige Mindestzeit', () => {
    expect(fruehestesAlter(person({ berufsstart: 2020, luecken: 40 }), heute)).toBeNull();
  });
  it('begrenzt den Abschlag bei Schwerbehinderung auf 10,8 Prozent', () => {
    const a = person({ schwerbehindert: true, berufsstart: 1998 });
    expect(fruehestesAlter(a, heute)).toBe(J(62));
    expect(zugang(a, J(62))?.faktor).toBeCloseTo(0.892, 6);
  });
  it('zahlt nach der Regelaltersgrenze 0,5 Prozent je Monat mehr', () => {
    expect(zugang(person(), J(68))?.faktor).toBeCloseTo(1.06, 6);
  });
  it('beginnt am Ersten des Folgemonats', () => {
    expect(rentenbeginn(person(), J(67))).toBe(monat(2047, 4));
  });
});

describe('Rentenhöhe', () => {
  it('gibt für ein Durchschnittsgehalt genau einen Punkt im Jahr', () => {
    expect(punkteProJahr(53452, heute)).toBe(1);
  });
  it('deckelt an der Beitragsbemessungsgrenze', () => {
    expect(punkteProJahr(500_000, heute)).toBeCloseTo(106200 / 53452, 6);
  });
  it('rechnet Punkte mal Zugangsfaktor mal Rentenwert', () => {
    const e = berechne(person(), J(67), heute)!;
    expect(e.punkte).toBeCloseTo(25 + 20.25, 6);
    expect(e.brutto).toBeCloseTo(45.25 * 42.52, 4);
  });
  it('schätzt Punkte mit Erziehungszeiten, wenn keine Renteninformation vorliegt', () => {
    const a = person({ punkte: null, kinder: 2, erziehung: true, luecken: 2 });
    expect(punkteBisHeute(a, heute)).toBeCloseTo(24.5 + 5.9976, 6);
  });
});

describe('Abgaben', () => {
  it('nimmt den Besteuerungsanteil nach Rentenbeginn', () => {
    expect(besteuerungsanteil(2027)).toBeCloseTo(0.845, 6);
    expect(besteuerungsanteil(2058)).toBe(1);
    expect(besteuerungsanteil(2070)).toBe(1);
  });
  it('bildet den Steuertarif ohne Sprünge ab', () => {
    expect(einkommensteuer(12348)).toBe(0);
    expect(einkommensteuer(17799)).toBe(1034);
    expect(einkommensteuer(17800)).toBe(1035);
    expect(einkommensteuer(69879) - einkommensteuer(69878)).toBeLessThanOrEqual(1);
    expect(einkommensteuer(277826) - einkommensteuer(277825)).toBeLessThanOrEqual(1);
  });
  it('zieht Krankenkasse und Pflege ab, bei Kinderlosen mehr', () => {
    const w = jahreswerte(heute);
    const mit = nettorente(1500, 2047, false, w);
    const ohne = nettorente(1500, 2047, true, w);
    expect(mit.krankenkasse).toBeCloseTo(131.25, 2);
    expect(mit.pflege).toBeCloseTo(54, 2);
    expect(ohne.pflege).toBeCloseTo(67.5, 2);
    expect(mit.netto).toBeCloseTo(1500 - 131.25 - 54 - mit.steuer, 6);
  });
});

describe('Planung', () => {
  it('findet den Gleichstand zweier Rentenbeginne', () => {
    const a = person({ berufsstart: 1998 });
    const frueh = berechne(a, J(63), heute)!;
    const spaet = berechne(a, J(67), heute)!;
    const m = gleichstand(frueh, spaet)!;
    const summe = (e: typeof frueh) => e.brutto * (m - e.alter);
    expect(summe(spaet)).toBeGreaterThanOrEqual(summe(frueh));
    expect(gleichstand(spaet, frueh)).toBeNull();
  });
  it('gleicht mit der Zahlung den Abschlag genau aus', () => {
    const e = berechne(person({ berufsstart: 1998 }), J(63), heute)!;
    const gekauft = ausgleichszahlung(e, heute) / (53452 * 0.186);
    expect((e.punkte + gekauft) * e.zugang.faktor).toBeCloseTo(e.punkte, 6);
  });
  it('spart ohne Rendite genau die Auszahlungssumme an', () => {
    const s = sparrate(100, 240, J(67), 0);
    expect(s.kapital).toBeCloseTo(100 * 23 * 12, 6);
    expect(s.rate).toBeCloseTo((100 * 23 * 12) / 240, 6);
    expect(sparrate(100, 240, J(67), 0.02).rate!).toBeLessThan(s.rate!);
  });
});

describe('Reformpläne', () => {
  it('hebt die Altersgrenze erst ab Jahrgang 1968 an', () => {
    const grenze = (geburtsjahr: number) => regelaltersgrenzeReform(person({ geburtsjahr }));
    expect([1964, 1967].map(grenze)).toEqual([J(67), J(67)]);
    expect([1968, 1977, 1987].map(grenze)).toEqual([J(67, 1), J(67, 6), J(68)]);
    expect([2029, 2035, 2047].map(vorsprung45)).toEqual([24, 18, 12]);
  });
  it('lässt bei Schwerbehinderung bis Jahrgang 1969 alles, wie es ist', () => {
    const a = { schwerbehindert: true, berufsstart: 1988 };
    expect(faktorReform(person({ ...a, geburtsjahr: 1969 }), J(62))).toBeCloseTo(0.892, 6);
    expect(faktorReform(person({ ...a, geburtsjahr: 1970 }), J(62))).toBeNull();
    expect(faktorReform(person({ ...a, geburtsjahr: 1970 }), J(62, 2))).toBeCloseTo(0.892, 6);
  });
  it('erhöht den Abschlag erst ab Juli 1965', () => {
    const a = { geburtsjahr: 1965, berufsstart: 1988 };
    expect(faktorReform(person({ ...a, geburtsmonat: 6 }), J(63))).toBeCloseTo(0.856, 6);
    expect(faktorReform(person({ ...a, geburtsmonat: 7 }), J(63))).toBeCloseTo(0.808, 6);
  });
  it('streicht die Rente mit 63 ab Jahrgang 1968', () => {
    expect(faktorReform(person({ geburtsjahr: 1968, berufsstart: 1990 }), J(63))).toBeNull();
  });
});
