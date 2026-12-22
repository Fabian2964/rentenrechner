import { jahrVon, monatVon } from '../data/werte';

const ganz = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const zwei = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });

export const zahl = (n: number) => zwei.format(n);
export const ganzzahl = (n: number) => ganz.format(n);
export const euro = (n: number) => `${ganz.format(Math.round(n))}\u00a0€`;
export const euroCent = (n: number) => `${n.toFixed(2).replace('.', ',')}\u00a0€`;
export const euroDifferenz = (n: number) => {
  const r = Math.round(n);
  return `${r > 0 ? '+' : r < 0 ? '−' : ''}${ganz.format(Math.abs(r))}\u00a0€`;
};
export const prozent = (n: number) =>
  `${(n * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 })}\u00a0%`;

export const MONATE = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember',
];

export const monatJahr = (m: number) => `${MONATE[monatVon(m) - 1]} ${jahrVon(m)}`;

const mehrzahl = (n: number, eins: string, viele: string) => `${n} ${n === 1 ? eins : viele}`;

/** „67 Jahre und 2 Monate“, im Dativ „67 Jahren und 2 Monaten“. */
export function dauer(monate: number, dativ = false): string {
  const j = Math.floor(monate / 12);
  const m = monate % 12;
  const teile = [];
  if (j) teile.push(mehrzahl(j, 'Jahr', dativ ? 'Jahren' : 'Jahre'));
  if (m || !j) teile.push(mehrzahl(m, 'Monat', dativ ? 'Monaten' : 'Monate'));
  return teile.join(' und ');
}

/** Kurzform für Alter: „67“ oder „66 J. 8 M.“ */
export const alterKurz = (monate: number) =>
  monate % 12 ? `${Math.floor(monate / 12)}\u00a0J.\u00a0${monate % 12}\u00a0M.` : `${monate / 12}`;

/** Liest „52.000“, „52 000 €“ oder „32,5“. Ungültiges ergibt `null`. */
export function liesZahl(text: string): number | null {
  let t = text.replace(/[\s€]/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}

export const datum = (iso: string) => {
  const [j, m, t] = iso.split('-').map(Number);
  return new Date(j!, m! - 1, t!).toLocaleDateString('de-DE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};
