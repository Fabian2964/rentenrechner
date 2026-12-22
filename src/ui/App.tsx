import { useEffect, useRef, useState } from 'preact/hooks';
import { heutigerMonat, monat, werte, werteVeraltet } from '../data/werte';
import { regelaltersgrenze } from '../rechnen/altersgrenzen';
import { Ergebnisseite } from './Ergebnis';
import {
  BEISPIEL,
  LEER,
  pruefe,
  speicher,
  alsAngaben,
  type Fehler,
  type Formular,
} from './formular';
import { datum, dauer, liesZahl } from './format';
import { Lebenslinie } from './Lebenslinie';
import { Methodik } from './Methodik';
import { SCHRITTE } from './Schritte';

const ERGEBNIS = SCHRITTE.length;

export function App() {
  const [gemerkt, setGemerkt] = useState(() => speicher.lies() !== null);
  const [f, setF] = useState<Formular>(() => speicher.lies() ?? LEER);
  const [schritt, setSchritt] = useState(() => (speicher.lies() ? ERGEBNIS : 0));
  const [fehler, setFehler] = useState<Fehler>({});
  const [beispiel, setBeispiel] = useState(false);
  const titel = useRef<HTMLHeadingElement>(null);
  const formular = useRef<HTMLFormElement>(null);
  const erster = useRef(true);

  useEffect(() => {
    if (erster.current) {
      erster.current = false;
      return;
    }
    titel.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [schritt]);

  const aendere = (teil: Partial<Formular>) => {
    setF((alt) => ({ ...alt, ...teil }));
    setFehler((alt) => {
      const neu = { ...alt };
      for (const k of Object.keys(teil)) delete neu[k as keyof Formular];
      return neu;
    });
  };

  const weiter = (e: Event) => {
    e.preventDefault();
    const neu = pruefe(f, schritt);
    setFehler(neu);
    if (Object.keys(neu).length) {
      requestAnimationFrame(() =>
        formular.current?.querySelector<HTMLElement>('[aria-invalid]')?.focus(),
      );
      return;
    }
    if (schritt === ERGEBNIS - 1 && gemerkt) speicher.schreibe(f);
    setSchritt(schritt + 1);
  };

  const merke = (an: boolean) => {
    setGemerkt(speicher.schreibe(an ? f : null) && an);
  };

  const neu = () => {
    speicher.schreibe(null);
    setGemerkt(false);
    setBeispiel(false);
    setF(LEER);
    setFehler({});
    setSchritt(0);
  };

  const hinweis = werteVeraltet() && (
    <p class="veraltet" role="status">
      Die Rechengrößen stammen vom {datum(werte.stand)}. Inzwischen können neue Werte gelten.
    </p>
  );

  if (schritt === ERGEBNIS) {
    return (
      <>
        {hinweis}
        <Ergebnisseite
          angaben={alsAngaben(f)}
          beispiel={beispiel}
          titel={titel}
          gemerkt={gemerkt}
          merke={merke}
          bearbeite={() => {
            setBeispiel(false);
            setSchritt(0);
          }}
          neu={neu}
        />
        <Methodik />
      </>
    );
  }

  const Schritt = SCHRITTE[schritt]!;
  const heute = heutigerMonat();
  const jahr = Number(f.geburtsjahr);
  const geburt = f.geburtsjahr && f.geburtsmonat ? monat(jahr, Number(f.geburtsmonat)) : null;
  const regel = geburt === null ? null : regelaltersgrenze(jahr);
  const start = liesZahl(f.berufsstart);
  const berufsstart =
    geburt !== null && start !== null && start >= jahr + 14 && start <= heute / 12
      ? monat(start, 7)
      : null;
  const rente = geburt === null ? null : geburt + regel! + 1;

  return (
    <>
      {hinweis}
      <main class="ablauf">
        <header class="ablauf-kopf">
          <p class="fortschritt">
            Schritt {schritt + 1} von {ERGEBNIS}
          </p>
          <h1 ref={titel} tabIndex={-1}>
            {Schritt.titel(f.vorname.trim())}
          </h1>
          <p class="einleitung">{Schritt.text}</p>
        </header>

        <Lebenslinie geburt={geburt} berufsstart={berufsstart} rente={rente} />
        <p class="linie-satz" aria-live="polite">
          {rente === null
            ? 'Hier entsteht Ihre Lebenslinie.'
            : rente > heute
              ? `Bis zu Ihrer Regelaltersgrenze von ${dauer(regel!, true)} sind es noch ${dauer(rente - heute)}.`
              : `Ihre Regelaltersgrenze von ${dauer(regel!, true)} haben Sie bereits erreicht.`}
        </p>

        <form ref={formular} onSubmit={weiter} noValidate>
          <Schritt.Felder f={f} aendere={aendere} fehler={fehler} />
          <div class="knoepfe">
            {schritt > 0 ? (
              <button type="button" class="knopf leise" onClick={() => setSchritt(schritt - 1)}>
                Zurück
              </button>
            ) : (
              <button
                type="button"
                class="knopf leise"
                onClick={() => {
                  setF(BEISPIEL);
                  setBeispiel(true);
                  setSchritt(ERGEBNIS);
                }}
              >
                Beispiel ansehen
              </button>
            )}
            <button type="submit" class="knopf">
              {schritt === ERGEBNIS - 1 ? 'Meine Rente zeigen' : 'Weiter'}
            </button>
          </div>
        </form>
        <p class="datenschutz">
          Ihre Angaben bleiben in diesem Browser. Der Rechner überträgt sie nirgendwohin.
        </p>
      </main>
    </>
  );
}
