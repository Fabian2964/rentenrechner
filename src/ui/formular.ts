import { heutigerMonat, jahrVon, monat } from '../data/werte';
import type { Angaben } from '../rechnen/typen';
import { liesZahl } from './format';

/** Eingaben, wie sie im Formular stehen. */
export interface Formular {
  vorname: string;
  geburtsjahr: string;
  geburtsmonat: string;
  berufsstart: string;
  brutto: string;
  luecken: number;
  quelle: 'information' | 'schaetzung';
  punkte: string;
  kinder: number;
  erziehung: boolean;
  schwerbehindert: boolean;
}

export const LEER: Formular = {
  vorname: '',
  geburtsjahr: '',
  geburtsmonat: '',
  berufsstart: '',
  brutto: '',
  luecken: 0,
  quelle: 'schaetzung',
  punkte: '',
  kinder: 0,
  erziehung: false,
  schwerbehindert: false,
};

export const BEISPIEL: Formular = {
  ...LEER,
  vorname: 'Katrin',
  geburtsjahr: '1976',
  geburtsmonat: '5',
  berufsstart: '1997',
  brutto: '49.500',
  luecken: 2,
  quelle: 'information',
  punkte: '27,4',
  kinder: 2,
  erziehung: true,
};

export type Fehler = Partial<Record<keyof Formular, string>>;

/** Prüft einen Schritt (0 bis 3) und nennt je Feld, was zu tun ist. */
export function pruefe(f: Formular, schritt: number, heute = heutigerMonat()): Fehler {
  const jahr = jahrVon(heute);
  const fehler: Fehler = {};
  if (schritt === 0) {
    if (!f.geburtsmonat) fehler.geburtsmonat = 'Bitte wählen Sie Ihren Geburtsmonat.';
    if (!f.geburtsjahr) fehler.geburtsjahr = 'Bitte wählen Sie Ihr Geburtsjahr.';
  }
  if (schritt === 1) {
    const start = liesZahl(f.berufsstart);
    const frueh = Number(f.geburtsjahr) + 14;
    if (start === null || !Number.isInteger(start) || start < frueh || start > jahr) {
      fehler.berufsstart = `Bitte geben Sie ein Jahr zwischen ${frueh} und ${jahr} ein.`;
    } else if (f.luecken > jahr - start) {
      fehler.luecken = 'Das sind mehr Jahre, als seit Ihrem Berufsstart vergangen sind.';
    }
    const brutto = liesZahl(f.brutto);
    if (brutto === null) {
      fehler.brutto = 'Bitte geben Sie Ihr Bruttogehalt im Jahr ein, zum Beispiel 48.000.';
    } else if (brutto > 0 && brutto < 6000) {
      fehler.brutto = 'Das wirkt wie ein Monatsgehalt. Bitte geben Sie das Gehalt im Jahr ein.';
    }
  }
  if (schritt === 2 && f.quelle === 'information') {
    const p = liesZahl(f.punkte);
    if (p === null || p > 120) {
      fehler.punkte = 'Bitte geben Sie Ihre Entgeltpunkte ein, zum Beispiel 24,85.';
    }
  }
  return fehler;
}

export const alsAngaben = (f: Formular): Angaben => ({
  vorname: f.vorname.trim(),
  geburtsjahr: Number(f.geburtsjahr),
  geburtsmonat: Number(f.geburtsmonat),
  berufsstart: liesZahl(f.berufsstart) ?? 0,
  luecken: f.luecken,
  bruttoJahr: liesZahl(f.brutto) ?? 0,
  punkte: f.quelle === 'information' ? liesZahl(f.punkte) : null,
  kinder: f.kinder,
  erziehung: f.kinder > 0 && f.erziehung,
  schwerbehindert: f.schwerbehindert,
});

/** Heutiges Alter in Monaten, sobald Monat und Jahr gewählt sind. */
export const alterHeute = (f: Formular, heute = heutigerMonat()) =>
  f.geburtsjahr && f.geburtsmonat
    ? heute - monat(Number(f.geburtsjahr), Number(f.geburtsmonat))
    : null;

const SCHLUESSEL = 'rentenrechner.angaben.v1';

/** Merkt Angaben nur auf Wunsch und nur in diesem Browser. */
export const speicher = {
  lies(): Formular | null {
    try {
      const roh = localStorage.getItem(SCHLUESSEL);
      return roh ? { ...LEER, ...(JSON.parse(roh) as Partial<Formular>) } : null;
    } catch {
      return null;
    }
  },
  schreibe(f: Formular | null): boolean {
    try {
      if (f) localStorage.setItem(SCHLUESSEL, JSON.stringify(f));
      else localStorage.removeItem(SCHLUESSEL);
      return true;
    } catch {
      return false;
    }
  },
};
