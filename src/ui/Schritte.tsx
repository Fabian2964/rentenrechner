import type { FunctionComponent } from 'preact';
import { heutigerMonat, jahrVon } from '../data/werte';
import { Feld, Schalter, Segmente, Stepper, Textfeld, beschrieben } from './bausteine';
import { ordneBetrag, type Fehler, type Formular } from './formular';
import { MONATE, liesZahl } from './format';

interface FelderProps {
  f: Formular;
  aendere: (teil: Partial<Formular>) => void;
  fehler: Fehler;
}

interface Schritt {
  titel: (vorname: string) => string;
  text: string;
  Felder: FunctionComponent<FelderProps>;
}

const mitName = (vorname: string, satz: string) =>
  vorname ? `${vorname}, ${satz}` : satz.charAt(0).toUpperCase() + satz.slice(1);

const JUENGSTE = 18;
const AELTESTE = 69;

function Person({ f, aendere, fehler }: FelderProps) {
  const jahr = jahrVon(heutigerMonat());
  const jahre = Array.from({ length: AELTESTE - JUENGSTE + 1 }, (_, i) => jahr - JUENGSTE - i);
  return (
    <div class="gruppe">
      <Textfeld
        id="vorname"
        label="Vorname"
        wert={f.vorname}
        setze={(vorname) => aendere({ vorname })}
        platzhalter="Freiwillig"
        autocomplete="given-name"
      />
      <Feld id="geburtsmonat" label="Geburtsmonat" fehler={fehler.geburtsmonat}>
        <select
          id="geburtsmonat"
          value={f.geburtsmonat}
          onChange={(e) => aendere({ geburtsmonat: e.currentTarget.value })}
          {...beschrieben('geburtsmonat', false, fehler.geburtsmonat)}
        >
          <option value="">Auswählen</option>
          {MONATE.map((m, i) => (
            <option key={m} value={String(i + 1)}>
              {m}
            </option>
          ))}
        </select>
      </Feld>
      <Feld id="geburtsjahr" label="Geburtsjahr" fehler={fehler.geburtsjahr}>
        <select
          id="geburtsjahr"
          value={f.geburtsjahr}
          onChange={(e) => aendere({ geburtsjahr: e.currentTarget.value })}
          {...beschrieben('geburtsjahr', false, fehler.geburtsjahr)}
        >
          <option value="">Auswählen</option>
          {jahre.map((j) => (
            <option key={j} value={String(j)}>
              {j}
            </option>
          ))}
        </select>
      </Feld>
    </div>
  );
}

function Arbeit({ f, aendere, fehler }: FelderProps) {
  return (
    <div class="gruppe">
      <Textfeld
        id="berufsstart"
        label="Berufsstart"
        art="numeric"
        platzhalter="z. B. 2004"
        wert={f.berufsstart}
        setze={(berufsstart) => aendere({ berufsstart })}
        hilfe="Das Jahr Ihrer ersten Ausbildung oder Anstellung mit Rentenbeiträgen."
        fehler={fehler.berufsstart}
      />
      <Textfeld
        id="brutto"
        label="Bruttogehalt im Jahr"
        art="decimal"
        einheit="€"
        platzhalter="z. B. 48.000"
        wert={f.brutto}
        setze={(brutto) => aendere({ brutto })}
        ordne={ordneBetrag}
        hilfe="Mit Weihnachts- und Urlaubsgeld. Wer gerade nichts verdient, trägt 0 ein."
        fehler={fehler.brutto}
      />
      <Stepper
        id="luecken"
        label="Jahre ohne Rentenbeiträge"
        wert={f.luecken}
        max={50}
        setze={(luecken) => aendere({ luecken })}
        hilfe="Seit dem Berufsstart, etwa durch Studium, Selbstständigkeit, Ausland oder Familienzeit."
        fehler={fehler.luecken}
      />
    </div>
  );
}

const QUELLEN = [
  ['schaetzung', 'Bitte schätzen'],
  ['information', 'Ich kenne meine Punkte'],
] as const;

function Rentenkonto({ f, aendere, fehler }: FelderProps) {
  return (
    <>
      <Segmente
        name="quelle"
        legende="Woher kommen die Entgeltpunkte?"
        wert={f.quelle}
        optionen={QUELLEN}
        setze={(quelle) => aendere({ quelle })}
      />
      {f.quelle === 'information' ? (
        <div class="gruppe">
          <Textfeld
            id="punkte"
            label="Entgeltpunkte"
            art="decimal"
            platzhalter="z. B. 24,85"
            wert={f.punkte}
            setze={(punkte) => aendere({ punkte })}
            hilfe="Die Zahl steht auf der Rückseite Ihrer Renteninformation. Sie kommt ab 27 Jahren jährlich, ab 55 Jahren tritt alle drei Jahre die ausführliche Rentenauskunft an ihre Stelle."
            fehler={fehler.punkte}
          />
        </div>
      ) : (
        <>
          <div class="gruppe">
            <Textfeld
              id="frueher"
              label="Früheres Gehalt im Schnitt"
              art="decimal"
              einheit="€"
              platzhalter={(liesZahl(f.brutto) ?? 0) > 0 ? 'Wie heute' : 'z. B. 36.000'}
              wert={f.frueher}
              setze={(frueher) => aendere({ frueher })}
              ordne={ordneBetrag}
              hilfe="Brutto im Jahr. Denken Sie an das, was Ihre früheren Stellen heute einbrächten."
              fehler={fehler.frueher}
            />
          </div>
          <p class="notiz">
            Daraus schätzen wir Ihre bisherigen Punkte. Genauer wird es mit der Zahl aus Ihrer
            Renteninformation.
          </p>
        </>
      )}
    </>
  );
}

function Besonderes({ f, aendere }: FelderProps) {
  return (
    <div class="gruppe">
      <Stepper
        id="kinder"
        label="Kinder"
        wert={f.kinder}
        max={12}
        setze={(kinder) => aendere({ kinder, erziehung: kinder > 0 && f.erziehung })}
        hilfe="Eltern zahlen im Ruhestand weniger für die Pflegeversicherung."
      />
      {f.kinder > 0 && (
        <Schalter
          id="erziehung"
          label="Erziehungszeiten zählen für mich"
          an={f.erziehung}
          setze={(erziehung) => aendere({ erziehung })}
          hilfe={
            f.quelle === 'information'
              ? 'In Ihren Punkten sind sie enthalten, sobald sie im Rentenkonto stehen. Hier zählen sie für Ihre Versicherungsjahre.'
              : 'Bis zu drei Jahre je Kind zählen für die Rente. Sie stehen dem Elternteil zu, der das Kind überwiegend erzogen hat.'
          }
        />
      )}
      <Schalter
        id="schwerbehindert"
        label="Schwerbehinderung"
        an={f.schwerbehindert}
        setze={(schwerbehindert) => aendere({ schwerbehindert })}
        hilfe="Ab einem Grad von 50 ist die Rente bis zu zwei Jahre früher ohne Abschlag möglich."
      />
    </div>
  );
}

export const SCHRITTE: readonly Schritt[] = [
  {
    titel: () => 'Wann können Sie in Rente, und mit wie viel Geld?',
    text: 'Vier kurze Schritte bis zu Ihrer persönlichen Antwort.',
    Felder: Person,
  },
  {
    titel: (n) => mitName(n, 'wie sieht Ihr Arbeitsleben aus?'),
    text: 'Ihr Gehalt und Ihre Beitragsjahre bestimmen, wie viel Rente Sie sammeln.',
    Felder: Arbeit,
  },
  {
    titel: (n) => mitName(n, 'was steht schon auf Ihrem Rentenkonto?'),
    text: 'Die Rentenversicherung zählt in Entgeltpunkten. Ein Durchschnittsgehalt bringt einen Punkt im Jahr.',
    Felder: Rentenkonto,
  },
  {
    titel: (n) => mitName(n, 'was gehört noch zu Ihrem Leben?'),
    text: 'Diese Angaben ändern, wann Sie gehen können und was am Ende übrig bleibt.',
    Felder: Besonderes,
  },
];
