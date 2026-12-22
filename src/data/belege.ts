import { heutigerMonat, jahreswerte, jahrVon, rentenwert, werte } from './werte';

export interface Beleg {
  angabe: string;
  wert: string;
  quellen: readonly QuellenId[];
}

const IDS = [
  'rwbestv',
  'drv-anpassung',
  'rechengroessen',
  'drv2027',
  'sgb6-70',
  'sgb6-77',
  'sgb6-235',
  'sgb6-36',
  'sgb6-236',
  'sgb6-236a',
  'sgb6-37',
  'sgb6-38',
  'sgb6-236b',
  'sgb6-50',
  'sgb6-51',
  'sgb6-57',
  'sgb6-58',
  'sgb6-99',
  'sgb6-109',
  'sgb6-187a',
  'drv-erziehung',
  'muetterrente',
  'bmg-beitraege',
  'bmg-zusatz',
  'sgb5-249a',
  'sgb11-59',
  'bundesrat',
  'estg-22',
  'estg-32a',
  'estg-9a',
  'estg-10c',
  'steuer2027',
  'rvbericht',
  'refe',
  'faktenpapier',
  'kompromiss',
  'refe-behinderung',
  'sgb5-243',
  'estg-39b',
  'solzg-3',
  'soli-tk',
  'pflege-tk',
  'alv2027',
  'finanztip-luecke',
  'test-luecke',
  'vorsorge-luecke',
  'ezb',
  'sterbetafel',
] as const;
export type QuellenId = (typeof IDS)[number];
export const quellenIds: readonly QuellenId[] = IDS;

export const quelle = (id: QuellenId) => werte.quellen.find((q) => q.id === id)!;

const z = (n: number, stellen = 0) =>
  n.toLocaleString('de-DE', { minimumFractionDigits: stellen, maximumFractionDigits: 2 });
const p = (n: number) => `${z(n * 100)}\u00a0%`;

/** Jede Zahl und Regel, mit der der Rechner arbeitet, samt Quelle. Die Werte kommen aus den Daten. */
export function belege(heute = heutigerMonat()): Beleg[] {
  const w = jahreswerte(heute);
  const jahr = jahrVon(heute);
  const s = werte.steuertarif;
  return [
    {
      angabe: 'Aktueller Rentenwert',
      wert: `${z(rentenwert(heute), 2)}\u00a0€`,
      quellen: ['rwbestv', 'drv-anpassung'],
    },
    {
      angabe: `Durchschnittsentgelt ${jahr}, vorläufig`,
      wert: `${z(w.durchschnittsentgelt)}\u00a0€`,
      quellen: ['rechengroessen', 'drv2027'],
    },
    {
      angabe: `Beitragsbemessungsgrenze Rente ${jahr}`,
      wert: `${z(w.beitragsbemessungRente)}\u00a0€ im Jahr`,
      quellen: ['rechengroessen', 'drv2027'],
    },
    {
      angabe: `Beitragsbemessungsgrenze Krankenversicherung ${jahr}`,
      wert: `${z(w.beitragsbemessungKrankenkasseMonat, w.beitragsbemessungKrankenkasseMonat % 1 ? 2 : 0)}\u00a0€ im Monat`,
      quellen: ['rechengroessen'],
    },
    { angabe: 'Beitragssatz Rente', wert: p(w.beitragssatzRente), quellen: ['drv2027'] },
    {
      angabe: 'Krankenversicherung, davon trägt die Rentenversicherung die Hälfte',
      wert: `${p(w.krankenkasseAllgemein)} plus ${p(w.krankenkasseZusatz)} Zusatzbeitrag`,
      quellen: ['bmg-beitraege', 'bmg-zusatz', 'sgb5-249a'],
    },
    {
      angabe: 'Pflegeversicherung, tragen Rentner allein',
      wert: `${p(w.pflege)}, ohne Kinder ${p(w.pflege + w.pflegeZuschlagKinderlos)}`,
      quellen: ['bundesrat', 'sgb11-59'],
    },
    {
      angabe: 'Besteuerungsanteil der Rente',
      wert: 'Beginn 2027: 84,5\u00a0%, je Jahr 0,5 Punkte mehr, ab 2058: 100\u00a0%',
      quellen: ['estg-22', 'drv2027'],
    },
    {
      angabe: `Grundfreibetrag und Steuertarif ${s.gueltigAb}`,
      wert: `${z(s.grundfreibetrag)}\u00a0€`,
      quellen: ['estg-32a', 'steuer2027'],
    },
    {
      angabe: 'Pauschbeträge für Werbungskosten und Sonderausgaben',
      wert: '102\u00a0€ und 36\u00a0€ im Jahr',
      quellen: ['estg-9a', 'estg-10c'],
    },
    {
      angabe: 'Regelaltersgrenze',
      wert: 'steigt bis Jahrgang 1964 auf 67 Jahre',
      quellen: ['sgb6-235', 'drv2027'],
    },
    {
      angabe: 'Mit 35 Versicherungsjahren',
      wert: 'ab 63, mit Abschlag',
      quellen: ['sgb6-36', 'sgb6-236'],
    },
    {
      angabe: 'Mit 45 Versicherungsjahren',
      wert: 'ohne Abschlag, ab Jahrgang 1964 mit 65',
      quellen: ['sgb6-38', 'sgb6-236b', 'drv2027'],
    },
    {
      angabe: 'Mit Schwerbehinderung und 35 Versicherungsjahren',
      wert: 'ab Jahrgang 1964 mit 65, mit Abschlag ab 62',
      quellen: ['sgb6-37', 'sgb6-236a'],
    },
    {
      angabe: 'Abschlag und Zuschlag',
      wert: '0,3\u00a0% weniger je Monat früher, 0,5\u00a0% mehr je Monat später',
      quellen: ['sgb6-77', 'drv2027'],
    },
    { angabe: 'Mindestzeit für eine Altersrente', wert: 'fünf Jahre', quellen: ['sgb6-50'] },
    {
      angabe: 'Beginn der Rente',
      wert: 'im Monat, zu dessen Beginn alles erfüllt ist',
      quellen: ['sgb6-99'],
    },
    {
      angabe: 'Kindererziehung',
      wert: 'bis zu 36 Monate je Kind mit je 0,0833 Punkten',
      quellen: ['sgb6-70', 'drv-erziehung', 'muetterrente'],
    },
    {
      angabe: 'Erziehung bis zum zehnten Geburtstag',
      wert: 'zählt für 35 und 45 Versicherungsjahre',
      quellen: ['sgb6-57', 'sgb6-51'],
    },
    {
      angabe: 'Schule und Studium ab 17',
      wert: 'bis zu acht Jahre, nur für 35 Versicherungsjahre',
      quellen: ['sgb6-58', 'sgb6-51'],
    },
    {
      angabe: 'Abschlag durch Zahlung ausgleichen',
      wert: 'möglich ab 50 Jahren',
      quellen: ['sgb6-187a'],
    },
    {
      angabe: 'Erwartete Rentensteigerung bis 2040',
      wert: `im Schnitt ${p(werte.rentensteigerung.proJahr)} im Jahr`,
      quellen: ['rvbericht'],
    },
    {
      angabe: 'Reformentwurf: Altersgrenze',
      wert: 'ab Jahrgang 1968 an die Lebenserwartung gekoppelt, etwa sechs Monate in zehn Jahren',
      quellen: ['refe', 'faktenpapier'],
    },
    {
      angabe: 'Reformentwurf: Abschlag',
      wert: '0,4\u00a0% je Monat ab Geburt im Juli 1965',
      quellen: ['refe', 'faktenpapier'],
    },
    {
      angabe: 'Reformentwurf: frühester Beginn mit 35 Jahren',
      wert: 'ab Jahrgang 1968 mit 64',
      quellen: ['refe', 'faktenpapier'],
    },
    {
      angabe: 'Reformkompromiss: Vorsprung mit 45 Jahren',
      wert: '2035 noch 18, bis 2047 zwölf Monate',
      quellen: ['kompromiss'],
    },
    {
      angabe: 'Reformentwurf: Schwerbehinderung',
      wert: 'ab Jahrgang 1970 zwei Jahre vor der Regelaltersgrenze',
      quellen: ['refe', 'refe-behinderung'],
    },
    {
      angabe: 'Bedarf im Ruhestand, Faustregel',
      wert: '80\u00a0% des Nettoeinkommens für den gewohnten Lebensstandard, sparsam 65\u00a0%',
      quellen: ['finanztip-luecke', 'test-luecke', 'vorsorge-luecke'],
    },
    {
      angabe: `Abzüge vom Gehalt ${jahr}, Anteil der Beschäftigten`,
      wert: `Rente ${p(w.beitragssatzRente / 2)}, Kranken ${p((w.krankenkasseAllgemein + w.krankenkasseZusatz) / 2)}, Pflege ${p(w.pflege / 2)}, ohne Kinder ${p(w.pflege / 2 + w.pflegeZuschlagKinderlos)}, Arbeitslosen ${p(w.arbeitslosenversicherung / 2)}`,
      quellen: ['drv2027', 'bmg-beitraege', 'pflege-tk', 'alv2027'],
    },
    {
      angabe: 'Lohnsteuer: Pauschbetrag und Vorsorgepauschale',
      wert: `1.230\u00a0€ im Jahr, Krankenversicherung mit ${p(w.krankenkasseErmaessigt)} plus Zusatzbeitrag`,
      quellen: ['estg-9a', 'estg-39b', 'sgb5-243'],
    },
    {
      angabe: 'Solidaritätszuschlag',
      wert: `erst ab ${z(werte.solidaritaetszuschlag.freigrenze)}\u00a0€ Lohnsteuer im Jahr`,
      quellen: ['solzg-3', 'soli-tk'],
    },
    {
      angabe: 'Inflation für den Sparplan',
      wert: `${p(werte.inflation)} im Jahr, Ziel der Europäischen Zentralbank`,
      quellen: ['ezb'],
    },
    {
      angabe: 'Lebenserwartung mit 65',
      wert: 'im Schnitt noch 18,0 Jahre für Männer und 21,1 Jahre für Frauen',
      quellen: ['sterbetafel'],
    },
  ];
}
