import { describe, expect, it } from 'vitest';
import { jahreswerte, monat } from '../src/data/werte';
import { nettogehalt, solidaritaetszuschlag } from '../src/rechnen/abgaben';
import { inHeutigemGeld, sparplan, sparrate, type Sparziel } from '../src/rechnen/planung';
import { BEISPIEL, LEER, alsPlan } from '../src/ui/formular';

const w2026 = jahreswerte(monat(2026, 12));

describe('Nettogehalt', () => {
  // https://www.finanz.de/steuern/brutto-netto-rechner/4000-euro/ (2026, Steuerklasse I, kinderlos)
  it('trifft 2.605,50 Euro bei 4.000 Euro brutto', () => {
    expect(nettogehalt(48_000, true, w2026)).toBeCloseTo(2605.5, 1);
  });
  it('steigt immer mit dem Brutto, auch über alle Grenzen hinweg', () => {
    let vorher = 0;
    for (let b = 6000; b <= 400_000; b += 500) {
      const n = nettogehalt(b, false, w2026);
      expect(n).toBeGreaterThan(vorher);
      expect(n).toBeLessThan(b / 12);
      vorher = n;
    }
  });
  it('erhebt den Solidaritätszuschlag erst über der Freigrenze und dann gleitend', () => {
    expect(solidaritaetszuschlag(20_350)).toBe(0);
    expect(solidaritaetszuschlag(21_350)).toBeCloseTo(119, 6);
    expect(solidaritaetszuschlag(60_000)).toBeCloseTo(3300, 6);
  });
});

const ziel = (x: Partial<Sparziel> = {}): Sparziel => ({
  bedarf: 500,
  monateBisRente: 240,
  alter: 67 * 12,
  reichtBis: 90,
  rendite: 0.04,
  erspartes: 0,
  ...x,
});

/** Führt das Konto Monat für Monat, unabhängig von den Formeln im Rechenkern. */
function konto(z: Sparziel, rate: (monat: number) => number): number {
  const zins = (1 + z.rendite) ** (1 / 12);
  const teuerung = 1.02 ** (1 / 12);
  let stand = z.erspartes;
  let preise = 1;
  for (let m = 0; m < z.monateBisRente; m++) {
    stand = stand * zins + rate(m);
    preise *= teuerung;
  }
  for (let m = 0; m < z.reichtBis * 12 - z.alter; m++) {
    stand = (stand - z.bedarf * preise) * zins;
    preise *= teuerung;
  }
  return stand;
}

describe('Sparplan', () => {
  for (const rendite of [0, 0.02, 0.04, 0.07])
    for (const erspartes of [0, 20_000])
      it(`leert das Konto genau zum Ziel (${rendite * 100} %, ${erspartes} € vorhanden)`, () => {
        const z = ziel({ rendite, erspartes });
        const ende = sparplan(z).kapitalSpaeter;
        const n = z.monateBisRente;
        const fest = sparrate(ende, n, rendite)!;
        const steigend = sparrate(ende, n, rendite, { steigt: 0.02 })!;
        const spaeter = sparrate(ende, n, rendite, { warten: 60 })!;
        expect(Math.abs(konto(z, () => fest))).toBeLessThan(0.01);
        expect(Math.abs(konto(z, (m) => steigend * 1.02 ** Math.floor(m / 12)))).toBeLessThan(0.01);
        expect(Math.abs(konto(z, (m) => (m < 60 ? 0 : spaeter)))).toBeLessThan(0.01);
        expect(steigend).toBeLessThan(fest);
        expect(spaeter).toBeGreaterThan(fest);
      });

  // https://www.ihre-vorsorge.de/altersvorsorge/allgemein-altersvorsorge/wie-gross-ist-meine-rentenluecke
  it('braucht für 1.800 Euro über 25 Jahre bei 3 Prozent rund 380.000 Euro', () => {
    const z = ziel({ bedarf: 1800, alter: 65 * 12, rendite: 1.03 * 1.02 - 1 });
    expect(Math.abs(sparplan(z).kapital / 380_000 - 1)).toBeLessThan(0.01);
  });
  it('rechnet Erspartes an und meldet nie eine negative Lücke', () => {
    const s = sparplan(ziel({ erspartes: 1_000_000 }));
    expect(s.luecke).toBe(0);
    expect(s.ausErspartem).toBe(500);
    expect(sparplan(ziel({ bedarf: -200 })).kapital).toBe(0);
    const teil = sparplan(ziel({ erspartes: 30_000 }));
    expect(teil.ausErspartem + teil.luecke).toBeCloseTo(500, 9);
  });
  it('nennt ohne Zeit zum Sparen keine Rate', () => {
    expect(sparrate(1000, 0, 0.04)).toBeNull();
    expect(sparrate(1000, 48, 0.04, { warten: 60 })).toBeNull();
  });
  it('rechnet spätere Beträge in heutige Kaufkraft um', () => {
    expect(inHeutigemGeld(102, 12)).toBeCloseTo(100, 9);
  });
});

describe('Eingaben zur Rentenlücke', () => {
  it('schätzt das Netto und nimmt sonst die Eingabe', () => {
    const p = alsPlan(BEISPIEL, monat(2026, 12));
    expect(p.netto).toBe(p.geschaetzt);
    expect(alsPlan({ ...BEISPIEL, netto: '3.000' }).netto).toBe(3000);
  });
  it('meldet Fehler nur am betroffenen Feld und rechnet weiter', () => {
    const p = alsPlan({ ...BEISPIEL, zusatzrente: 'viel', erspartes: '5.000' });
    expect(Object.keys(p.fehler)).toEqual(['zusatzrente']);
    expect(p.zusatzrente).toBe(0);
    expect(p.erspartes).toBe(5000);
  });
  it('schätzt ohne jedes Gehalt nichts', () => {
    expect(alsPlan({ ...LEER, quelle: 'information', punkte: '30', brutto: '0' }).netto).toBeNull();
  });
});
