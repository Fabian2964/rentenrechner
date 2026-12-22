import { describe, expect, it } from 'vitest';
import { belege, quelle, quellenIds } from '../src/data/belege';
import { jahreswerte, monat, rentenwert, werte } from '../src/data/werte';
import { besteuerungsanteil, einkommensteuer, nettorente } from '../src/rechnen/abgaben';
import { ausgleichszahlung } from '../src/rechnen/planung';
import { berechne } from '../src/rechnen/rente';
import type { Angaben } from '../src/rechnen/typen';

const w2026 = jahreswerte(monat(2026, 12));
const w2027 = jahreswerte(monat(2027, 1));

describe('Quellen', () => {
  it('belegt jede Angabe mit mindestens einer vorhandenen Quelle', () => {
    for (const b of belege()) {
      expect(b.quellen.length, b.angabe).toBeGreaterThan(0);
      for (const id of b.quellen) expect(quelle(id)?.url, id).toMatch(/^https:\/\//);
    }
  });
  it('führt keine Quelle, die niemand nutzt', () => {
    const genutzt = new Set(belege().flatMap((b) => b.quellen));
    expect(quellenIds.filter((id) => !genutzt.has(id) && id !== 'sgb6-109')).toEqual([]);
    expect(werte.quellen.map((q) => q.id).sort()).toEqual([...quellenIds].sort());
  });
});

// Ergebnisse, die andere veröffentlicht haben. Sie prüfen den Rechenkern von außen.
describe('Abgleich mit veröffentlichten Beispielen', () => {
  // https://www.gegen-hartz.de/news/so-viel-rente-bleibt-nach-45-jahren-arbeit
  it('45 Punkte ergeben 1.913,40 Euro, abzüglich 167,42 und 68,88 Euro', () => {
    const brutto = 45 * rentenwert(monat(2026, 12));
    const n = nettorente(brutto, 2026, false, w2026);
    expect(brutto).toBeCloseTo(1913.4, 2);
    expect(n.krankenkasse).toBeCloseTo(167.42, 2);
    expect(n.pflege).toBeCloseTo(68.88, 2);
    expect(nettorente(brutto, 2026, true, w2026).pflege).toBeCloseTo(80.36, 2);
  });

  // Tabelle des Bundesfinanzministeriums: Rentenbeginn 2026, steuerfrei bis 17.084 Euro.
  // Annahmen dort: Krankenversicherung ohne Zusatzbeitrag, Pflege ohne Zuschlag.
  // https://finanzamt.brandenburg.de/sixcms/media.php/9/Renten%20und%20Steuern_BMF-Tabelle%202026.pdf
  it('trifft die Steuergrenze des Bundesfinanzministeriums', () => {
    const ohneZusatz = { ...w2026, krankenkasseZusatz: 0 };
    expect(nettorente(17_084 / 12, 2026, false, ohneZusatz).steuer).toBe(0);
    expect(nettorente(17_120 / 12, 2026, false, ohneZusatz).steuer).toBeGreaterThan(0);
  });

  // https://www.cash-online.de/a/was-rentner-2026-von-ihrer-bruttorente-wirklich-behalten-731562/
  it('zieht bei 2.000 Euro mit 3,13 Prozent Zusatzbeitrag 177,30 und 72 Euro ab', () => {
    const n = nettorente(2000, 2026, false, { ...w2026, krankenkasseZusatz: 0.0313 });
    expect(n.krankenkasse).toBeCloseTo(177.3, 2);
    expect(n.pflege).toBeCloseTo(72, 2);
    const zuVersteuern = 24_000 * besteuerungsanteil(2026) - 138 - 12 * (n.krankenkasse + n.pflege);
    expect(zuVersteuern).toBeCloseTo(17_030, 0);
    expect(n.steuer).toBeCloseTo(einkommensteuer(zuVersteuern) / 12, 6);
  });

  // https://www.versichertenberater-dortmund.de/rentenabschlaege-ausgleichen-kosten-2026-2040/
  it('kommt beim Ausgleich von 14,4 Prozent auf 38 Punkte auf 63.555 und 61.762 Euro', () => {
    const petra: Angaben = {
      vorname: '',
      geburtsjahr: 1966,
      geburtsmonat: 6,
      berufsstart: 1988,
      luecken: 0,
      bruttoJahr: 0,
      bruttoFrueher: 0,
      punkte: 38,
      kinder: 1,
      erziehung: false,
      schwerbehindert: false,
    };
    const e = berechne(petra, 63 * 12, monat(2027, 1))!;
    expect(38 * e.rentenwert - e.brutto).toBeCloseTo(232.67, 2);
    expect(Math.abs(ausgleichszahlung(e, monat(2027, 1)) - 63_555)).toBeLessThan(5);
    expect(Math.abs(ausgleichszahlung(e, monat(2026, 12)) - 61_762)).toBeLessThan(5);
  });

  // Deutsche Rentenversicherung: freiwilliger Höchstbeitrag 1.646,10 Euro im Monat ab 2027.
  it('bestätigt Bemessungsgrenze und Beitragssatz über den Höchstbeitrag', () => {
    expect((w2027.beitragsbemessungRente / 12) * w2027.beitragssatzRente).toBeCloseTo(1646.1, 2);
    expect((w2026.beitragsbemessungRente / 12) * w2026.beitragssatzRente).toBeCloseTo(1571.7, 2);
  });

  it('bestätigt den Rentenwert über die Anpassung von 40,79 Euro um 4,24 Prozent', () => {
    expect(40.79 * 1.0424).toBeCloseTo(rentenwert(monat(2026, 12)), 2);
  });
});
