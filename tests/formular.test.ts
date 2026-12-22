import { describe, expect, it } from 'vitest';
import { monat } from '../src/data/werte';
import { BEISPIEL, LEER, alsAngaben, ersteLuecke, ordneBetrag, pruefe } from '../src/ui/formular';
import { alterKurz, dauer, euroDifferenz, liesZahl } from '../src/ui/format';

describe('Zahlen lesen', () => {
  it.each([
    ['48.000', 48000],
    ['48000 €', 48000],
    ['48 000', 48000],
    ['1.234.567', 1234567],
    ['24,85', 24.85],
    ['24.85', 24.85],
    ['1.234,50', 1234.5],
    ['', null],
    ['abc', null],
    ['-5', null],
    ['12,3,4', null],
  ])('%s', (text, soll) => expect(liesZahl(text)).toBe(soll));
  it('ordnet Beträge und lässt Unlesbares stehen', () => {
    expect(ordneBetrag('48000')).toBe('48.000');
    expect(ordneBetrag('viel')).toBe('viel');
  });
});

describe('Texte', () => {
  it('bildet Dauer in Ein- und Mehrzahl', () => {
    expect(dauer(1)).toBe('1 Monat');
    expect(dauer(13)).toBe('1 Jahr und 1 Monat');
    expect(dauer(806, true)).toBe('67 Jahren und 2 Monaten');
    expect(alterKurz(804)).toBe('67');
    expect(euroDifferenz(-0.2)).toBe('0\u00a0€');
  });
});

describe('Prüfung der Eingaben', () => {
  const heute = monat(2026, 12);
  it('nennt beim leeren Formular den ersten Schritt, beim Beispiel keinen', () => {
    expect(ersteLuecke(LEER)).toBe(0);
    expect(ersteLuecke(BEISPIEL)).toBeNull();
  });
  it('erkennt ein Monatsgehalt', () => {
    expect(pruefe({ ...BEISPIEL, brutto: '3.500' }, 1, heute).brutto).toContain('Monatsgehalt');
  });
  it('lehnt unmögliche Jahre ab', () => {
    expect(pruefe({ ...BEISPIEL, berufsstart: '1980' }, 1, heute).berufsstart).toBeDefined();
    expect(pruefe({ ...BEISPIEL, berufsstart: '2030' }, 1, heute).berufsstart).toBeDefined();
    expect(pruefe({ ...BEISPIEL, luecken: 40 }, 1, heute).luecken).toBeDefined();
  });
  it('nimmt das heutige Gehalt, wenn kein früheres angegeben ist', () => {
    const f = { ...BEISPIEL, quelle: 'schaetzung' as const };
    expect(alsAngaben(f).bruttoFrueher).toBe(49500);
    expect(alsAngaben({ ...f, frueher: '30.000' }).bruttoFrueher).toBe(30000);
  });
});
