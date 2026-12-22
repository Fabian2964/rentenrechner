/** Altersgrenzen in Monaten nach §§ 235, 236, 236a und 236b SGB VI. */

export const FRUEHESTENS_LANGJAEHRIG = 63 * 12;
export const SPAETESTENS = 70 * 12;

export function regelaltersgrenze(geburtsjahr: number): number {
  if (geburtsjahr >= 1964) return 67 * 12;
  if (geburtsjahr >= 1958) return 66 * 12 + 2 * (geburtsjahr - 1958);
  return 65 * 12 + Math.max(0, geburtsjahr - 1946);
}

/** Abschlagsfrei nach 45 Versicherungsjahren. */
export function grenzeNach45Jahren(geburtsjahr: number): number {
  if (geburtsjahr >= 1964) return 65 * 12;
  return 63 * 12 + Math.max(0, 2 * (geburtsjahr - 1952));
}

/** Abschlagsfrei mit Schwerbehinderung nach 35 Versicherungsjahren. */
export function grenzeSchwerbehindert(geburtsjahr: number): number {
  if (geburtsjahr >= 1964) return 65 * 12;
  if (geburtsjahr >= 1958) return 64 * 12 + 2 * (geburtsjahr - 1958);
  return 63 * 12 + 7 + Math.max(0, geburtsjahr - 1953);
}
