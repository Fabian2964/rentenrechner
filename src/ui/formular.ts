import { heutigerMonat, jahreswerte, jahrVon } from '../data/werte';
import { nettogehalt } from '../rechnen/abgaben';
import type { Angaben } from '../rechnen/typen';
import { ganzzahl, liesZahl } from './format';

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
  frueher: string;
  kinder: number;
  erziehung: boolean;
  schwerbehindert: boolean;
  /** Eigenes Netto im Monat. Leer heißt: aus dem Gehalt schätzen. */
  netto: string;
  /** Bedarf im Ruhestand in Prozent des Nettos. */
  bedarf: Bedarf;
  zusatzrente: string;
  erspartes: string;
  /** Rendite im Jahr in Prozent, nach Kosten und Steuern. */
  rendite: number;
  reichtBis: number;
}

export type Bedarf = '65' | '80' | '100';

export const LEER: Formular = {
  vorname: '',
  geburtsjahr: '',
  geburtsmonat: '',
  berufsstart: '',
  brutto: '',
  luecken: 0,
  quelle: 'schaetzung',
  punkte: '',
  frueher: '',
  kinder: 0,
  erziehung: false,
  schwerbehindert: false,
  netto: '',
  bedarf: '80',
  zusatzrente: '',
  erspartes: '',
  rendite: 4,
  reichtBis: 90,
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
  if (schritt === 2 && f.quelle === 'schaetzung') {
    const brutto = liesZahl(f.brutto) ?? 0;
    const frueher = f.frueher.trim() ? liesZahl(f.frueher) : brutto;
    if (frueher === null || (frueher > 0 && frueher < 6000)) {
      fehler.frueher = 'Bitte geben Sie das Gehalt im Jahr ein, zum Beispiel 36.000.';
    } else if (frueher === 0) {
      fehler.frueher = 'Ohne heutiges Gehalt brauchen wir Ihr früheres für die Schätzung.';
    }
  }
  return fehler;
}

/** Erster Schritt mit fehlenden Angaben, oder `null`, wenn alles vollständig ist. */
export function ersteLuecke(f: Formular): number | null {
  for (let i = 0; i < 4; i++) if (Object.keys(pruefe(f, i)).length) return i;
  return null;
}

/** Setzt Tausenderpunkte, sobald ein Betrag fertig eingegeben ist. */
export const ordneBetrag = (text: string) => {
  const n = liesZahl(text);
  return n === null ? text : ganzzahl(n);
};

export const alsAngaben = (f: Formular): Angaben => ({
  vorname: f.vorname.trim(),
  geburtsjahr: Number(f.geburtsjahr),
  geburtsmonat: Number(f.geburtsmonat),
  berufsstart: liesZahl(f.berufsstart) ?? 0,
  luecken: f.luecken,
  bruttoJahr: liesZahl(f.brutto) ?? 0,
  bruttoFrueher: liesZahl(f.frueher) ?? liesZahl(f.brutto) ?? 0,
  punkte: f.quelle === 'information' ? liesZahl(f.punkte) : null,
  kinder: f.kinder,
  erziehung: f.kinder > 0 && f.erziehung,
  schwerbehindert: f.schwerbehindert,
});

export interface Plan {
  /** `null`, wenn weder Eingabe noch Gehalt vorliegen. */
  netto: number | null;
  geschaetzt: number | null;
  zusatzrente: number;
  erspartes: number;
  fehler: Fehler;
}

/** Eingaben zur Rentenlücke. Alle sind freiwillig, ein Fehler betrifft nur das eigene Feld. */
export function alsPlan(f: Formular, heute = heutigerMonat()): Plan {
  const a = alsAngaben(f);
  const gehalt = a.bruttoJahr || (a.punkte === null ? a.bruttoFrueher : 0);
  const geschaetzt = gehalt ? nettogehalt(gehalt, a.kinder === 0, jahreswerte(heute)) : null;
  const fehler: Fehler = {};
  const lies = (feld: 'netto' | 'zusatzrente' | 'erspartes', hinweis: string, max: number) => {
    if (!f[feld].trim()) return null;
    const n = liesZahl(f[feld]);
    if (n !== null && n <= max) return n;
    fehler[feld] = hinweis;
    return null;
  };
  return {
    netto:
      lies('netto', 'Bitte geben Sie Ihr Netto im Monat ein, zum Beispiel 2.500.', 50_000) ||
      geschaetzt,
    geschaetzt,
    zusatzrente:
      lies('zusatzrente', 'Bitte geben Sie den Betrag im Monat ein, zum Beispiel 300.', 50_000) ??
      0,
    erspartes:
      lies('erspartes', 'Bitte geben Sie einen Betrag ein, zum Beispiel 20.000.', 100_000_000) ?? 0,
    fehler,
  };
}

const SCHLUESSEL = 'rentenrechner.angaben.v1';

/** Merkt Angaben nur auf Wunsch und nur in diesem Browser. */
export const speicher = {
  lies(): Formular | null {
    try {
      const roh = localStorage.getItem(SCHLUESSEL);
      if (!roh) return null;
      const f = { ...LEER, ...(JSON.parse(roh) as Partial<Formular>) };
      return ersteLuecke(f) === null ? f : null;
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
