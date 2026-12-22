import { expect, it } from 'vitest';
import { monat } from '../src/data/werte';
import { SPAETESTENS } from '../src/rechnen/altersgrenzen';
import { reformvergleich } from '../src/rechnen/reform';
import { berechne, fruehestesAlter, geburt } from '../src/rechnen/rente';
import type { Angaben } from '../src/rechnen/typen';

/** Geht viele Lebensläufe durch und prüft Regeln, die immer gelten müssen. */
it('bleibt für alle Lebensläufe schlüssig', () => {
  const heute = monat(2027, 1);
  let anzahl = 0;
  const verstoesse: string[] = [];
  for (let geburtsjahr = 1958; geburtsjahr <= 2008; geburtsjahr += 2)
    for (const geburtsmonat of [1, 12])
      for (const start of [16, 19, 27])
        for (const luecken of [0, 5, 15])
          for (const bruttoJahr of [0, 30_000, 200_000])
            for (const schwerbehindert of [false, true]) {
              const a: Angaben = {
                vorname: '',
                geburtsjahr,
                geburtsmonat,
                berufsstart: geburtsjahr + start,
                luecken,
                bruttoJahr,
                bruttoFrueher: 30_000,
                punkte: null,
                kinder: 1,
                erziehung: true,
                schwerbehindert,
              };
              if (heute - geburt(a) >= SPAETESTENS) continue;
              const frueh = fruehestesAlter(a, heute);
              if (frueh === null) continue;
              anzahl++;
              let vorher = 0;
              for (let alter = frueh; alter <= SPAETESTENS; alter++) {
                const e = berechne(a, alter, heute);
                const ok =
                  e !== null &&
                  Number.isFinite(e.netto) &&
                  e.beginn > heute &&
                  e.netto > 0 &&
                  e.netto <= e.brutto &&
                  // Wer später geht, bekommt nie weniger brutto.
                  e.brutto >= vorher - 1e-9 &&
                  // Die Reformpläne bringen beim selben Beginn nie mehr.
                  reformvergleich(a, e).differenz <= 0.01;
                if (!ok) verstoesse.push(JSON.stringify([a, alter]));
                vorher = e?.brutto ?? 0;
              }
            }
  expect(anzahl).toBeGreaterThan(2000);
  expect(verstoesse.slice(0, 3)).toEqual([]);
});
