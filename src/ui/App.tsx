import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { heutigerMonat, monat, werte, werteVeraltet } from '../data/werte';
import { regelaltersgrenze } from '../rechnen/altersgrenzen';
import { Ergebnisseite } from './Ergebnis';
import {
  BEISPIEL,
  LEER,
  ersteLuecke,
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

type Ansicht = { schritt: number; beispiel: boolean };

export function App() {
  const [gespeichert] = useState(() => speicher.lies());
  const [gemerkt, setGemerkt] = useState(gespeichert !== null);
  const [bsp, setBsp] = useState<Formular>(BEISPIEL);
  const [f, setF] = useState<Formular>(gespeichert ?? LEER);
  const [{ schritt, beispiel }, setAnsicht] = useState<Ansicht>({
    schritt: gespeichert ? ERGEBNIS : 0,
    beispiel: false,
  });
  /** Wahr, sobald das eigene Ergebnis einmal zu sehen war. Dann geht es direkt dorthin zurück. */
  const [fertig, setFertig] = useState(gespeichert !== null);
  const [wunschalter, setWunschalter] = useState<number | null>(null);
  const [fehler, setFehler] = useState<Fehler>({});
  const titel = useRef<HTMLHeadingElement>(null);
  const formular = useRef<HTMLFormElement>(null);
  const erster = useRef(true);
  const aktuell = useRef(f);
  aktuell.current = f;

  // Die Zurück-Taste des Browsers blättert durch die Schritte.
  useEffect(() => {
    history.replaceState({ schritt, beispiel }, '');
    const zurueck = (e: PopStateEvent) => {
      const ziel = e.state as Ansicht | null;
      if (typeof ziel?.schritt !== 'number') return;
      const luecke = ziel.beispiel ? null : ersteLuecke(aktuell.current);
      setFehler({});
      setAnsicht({ ...ziel, schritt: Math.min(ziel.schritt, luecke ?? ERGEBNIS) });
    };
    addEventListener('popstate', zurueck);
    return () => removeEventListener('popstate', zurueck);
  }, []);

  // Vor dem Zeichnen, damit die Seite nicht unter dem Finger springt und einen Tipp verschluckt.
  useLayoutEffect(() => {
    if (erster.current) {
      erster.current = false;
      return;
    }
    titel.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [schritt, beispiel]);

  const gehe = (ziel: number, alsBeispiel = false) => {
    const ansicht = { schritt: ziel, beispiel: alsBeispiel };
    history.pushState(ansicht, '');
    setFehler({});
    setAnsicht(ansicht);
  };

  const aendere = (teil: Partial<Formular>) => {
    setF((alt) => ({ ...alt, ...teil }));
    setFehler((alt) => {
      const neu = { ...alt };
      for (const k of Object.keys(teil)) delete neu[k as keyof Formular];
      return neu;
    });
  };

  const zeigeFehler = (neu: Fehler) => {
    setFehler(neu);
    requestAnimationFrame(() =>
      formular.current?.querySelector<HTMLElement>('[aria-invalid]')?.focus(),
    );
  };

  const zumErgebnis = () => {
    const hier = pruefe(f, schritt);
    if (Object.keys(hier).length) return zeigeFehler(hier);
    const luecke = ersteLuecke(f);
    if (luecke !== null) {
      gehe(luecke);
      return zeigeFehler(pruefe(f, luecke));
    }
    if (gemerkt) speicher.schreibe(f);
    setFertig(true);
    gehe(ERGEBNIS);
  };

  const weiter = (e: Event) => {
    e.preventDefault();
    const neu = pruefe(f, schritt);
    if (Object.keys(neu).length) return zeigeFehler(neu);
    if (schritt === ERGEBNIS - 1) return zumErgebnis();
    gehe(schritt + 1);
  };

  /** Änderungen auf der Ergebnisseite gelten sofort, auch für gemerkte Angaben. */
  const aenderePlan = (teil: Partial<Formular>) => {
    if (beispiel) return setBsp((alt) => ({ ...alt, ...teil }));
    aendere(teil);
    if (gemerkt) speicher.schreibe({ ...f, ...teil });
  };

  const merke = (an: boolean) => {
    setGemerkt(speicher.schreibe(an ? f : null) && an);
  };

  const neu = () => {
    speicher.schreibe(null);
    setGemerkt(false);
    setFertig(false);
    setWunschalter(null);
    setF(LEER);
    gehe(0);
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
          key={beispiel ? 'beispiel' : 'eigen'}
          angaben={alsAngaben(beispiel ? bsp : f)}
          formular={beispiel ? bsp : f}
          aendere={aenderePlan}
          beispiel={beispiel}
          titel={titel}
          gemerkt={gemerkt}
          merke={merke}
          wunschalter={beispiel ? null : wunschalter}
          merkeAlter={(n) => !beispiel && setWunschalter(n)}
          bearbeite={() => gehe(0)}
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
              <button type="button" class="knopf leise" onClick={() => gehe(schritt - 1)}>
                Zurück
              </button>
            ) : (
              <button type="button" class="knopf leise" onClick={() => gehe(ERGEBNIS, true)}>
                Beispiel ansehen
              </button>
            )}
            {fertig && schritt < ERGEBNIS - 1 && (
              <button type="button" class="knopf leise" onClick={zumErgebnis}>
                Zum Ergebnis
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
