import daten from './werte.json';

export type Jahreswerte = (typeof daten.jahre)['2027'];

export const werte = daten;

/** Monate seit dem Jahr 0. Damit lassen sich Alter und Termine ganzzahlig rechnen. */
export const monat = (jahr: number, monat1bis12: number) => jahr * 12 + monat1bis12 - 1;
export const jahrVon = (m: number) => Math.floor(m / 12);
export const monatVon = (m: number) => (m % 12) + 1;
export const heutigerMonat = (d = new Date()) => monat(d.getFullYear(), d.getMonth() + 1);

const parse = (s: string) => {
  const [j, m] = s.split('-').map(Number);
  return monat(j!, m!);
};

/** Rechengrößen des Jahres. Fehlt das Jahr noch, gelten die jüngsten bekannten. */
export function jahreswerte(m: number): Jahreswerte {
  const alle = daten.jahre as Record<string, Jahreswerte>;
  const jahre = Object.keys(alle)
    .map(Number)
    .sort((a, b) => a - b);
  const passend = jahre.filter((j) => j <= jahrVon(m)).at(-1) ?? jahre[0]!;
  return alle[passend]!;
}

export function rentenwert(m: number): number {
  const passend = daten.rentenwerte.filter((r) => parse(r.ab) <= m).at(-1);
  return (passend ?? daten.rentenwerte[0]!).euro;
}

/** Wahr, sobald der nächste Prüftermin der Werte verstrichen ist. */
export const werteVeraltet = (heute = new Date()) =>
  heute > new Date(`${daten.pruefenBis}T23:59:59`);
