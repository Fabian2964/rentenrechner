export interface Angaben {
  vorname: string;
  geburtsjahr: number;
  geburtsmonat: number;
  /** Jahr, in dem die erste versicherungspflichtige Beschäftigung begann. */
  berufsstart: number;
  /** Jahre ohne Rentenbeiträge seit dem Berufsstart. */
  luecken: number;
  bruttoJahr: number;
  /** Früheres Gehalt im Schnitt, in heutigen Löhnen. Zählt nur, wenn Punkte geschätzt werden. */
  bruttoFrueher: number;
  /** Entgeltpunkte aus der Renteninformation. `null` heißt: schätzen. */
  punkte: number | null;
  kinder: number;
  /** Kindererziehungszeiten stehen dieser Person zu. */
  erziehung: boolean;
  schwerbehindert: boolean;
}

export type Weg = 'regel' | 'langjaehrig' | 'besonders-langjaehrig' | 'schwerbehindert';

export interface Zugang {
  weg: Weg;
  /** 1 = volle Rente, 0,9 = zehn Prozent Abschlag, 1,06 = sechs Prozent Zuschlag. */
  faktor: number;
}
