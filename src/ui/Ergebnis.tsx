import type { ComponentChildren, RefObject } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import { heutigerMonat, jahreswerte, jahrVon, monat, werte } from '../data/werte';
import { SPAETESTENS, regelaltersgrenze } from '../rechnen/altersgrenzen';
import { ausgleichszahlung, gleichstand } from '../rechnen/planung';
import { reformvergleich } from '../rechnen/reform';
import {
  abschlagsfreiesAlter,
  berechne,
  fruehestesAlter,
  geburt,
  versicherungsjahre,
  type Ergebnis,
} from '../rechnen/rente';
import type { Angaben, Weg } from '../rechnen/typen';
import { Schalter } from './bausteine';
import {
  alterKurz,
  dauer,
  euro,
  euroCent,
  euroDifferenz,
  ganzzahl,
  monatJahr,
  prozent,
  zahl,
} from './format';
import type { Formular } from './formular';
import { Karte } from './Karte';
import { Lebenslinie } from './Lebenslinie';
import { Rentenluecke } from './Rentenluecke';

interface Props {
  angaben: Angaben;
  formular: Formular;
  aendere: (teil: Partial<Formular>) => void;
  beispiel: boolean;
  titel: RefObject<HTMLHeadingElement | null>;
  gemerkt: boolean;
  merke: (an: boolean) => void;
  wunschalter: number | null;
  merkeAlter: (n: number) => void;
  bearbeite: () => void;
  neu: () => void;
}

const WEGE: Record<Weg, string> = {
  regel: 'Regelaltersrente',
  langjaehrig: 'Altersrente nach 35 Versicherungsjahren',
  'besonders-langjaehrig': 'Altersrente nach 45 Versicherungsjahren',
  schwerbehindert: 'Altersrente mit Schwerbehinderung',
};

export function Ergebnisseite(p: Props) {
  const heute = heutigerMonat();
  const frueh = fruehestesAlter(p.angaben, heute);
  if (frueh === null) {
    return (
      <main class="ablauf">
        <header class="ablauf-kopf">
          <h1 ref={p.titel} tabIndex={-1}>
            Bis 70 reichen Ihre Beitragsjahre noch nicht
          </h1>
          <p class="einleitung">
            Für eine gesetzliche Rente brauchen Sie mindestens fünf Versicherungsjahre. Freiwillige
            Beiträge können die Lücke schließen. Die Deutsche Rentenversicherung berät dazu
            kostenlos.
          </p>
        </header>
        <div class="knoepfe">
          <button type="button" class="knopf" onClick={p.bearbeite}>
            Angaben ändern
          </button>
        </div>
      </main>
    );
  }
  return <Ergebnisinhalt {...p} heute={heute} frueh={frueh} />;
}

function Ergebnisinhalt({
  angaben: a,
  formular,
  aendere,
  beispiel,
  titel,
  gemerkt,
  merke,
  wunschalter,
  merkeAlter,
  bearbeite,
  neu,
  heute,
  frueh,
}: Props & { heute: number; frueh: number }) {
  const regel = regelaltersgrenze(a.geburtsjahr);
  const [alter, setzeAlter] = useState(() => Math.max(frueh, wunschalter ?? regel));
  const setAlter = (n: number) => {
    setzeAlter(n);
    merkeAlter(n);
  };
  const e = useMemo(() => berechne(a, alter, heute)!, [a, alter, heute]);
  const bis = Math.max(0, e.beginn - heute);
  const ohneAbschlag = abschlagsfreiesAlter(a, heute);

  const marken = [
    [frueh, 'Frühestens'],
    [ohneAbschlag, 'Ohne Abschlag'],
    [Math.max(frueh, regel), 'Regulär'],
    [SPAETESTENS, 'Mit Zuschlag'],
  ] as const;
  const gesehen = new Set<number>();
  const auswahl = marken.filter(([m]) => m !== null && !gesehen.has(m) && gesehen.add(m));

  return (
    <main class="ergebnis">
      <section class="buehne" aria-label="Ihre Rente">
        <div class="kopfzeile">
          {beispiel ? <span>Beispiel mit erfundenen Angaben</span> : <span />}
          <button type="button" class="knopf klein leise" onClick={bearbeite}>
            {beispiel ? 'Mit meinen Angaben rechnen' : 'Angaben ändern'}
          </button>
        </div>
        <div class="antwort">
          <div>
            <h1 ref={titel} tabIndex={-1}>
              {a.vorname ? `${a.vorname}, das` : 'Das'} bleibt Ihnen mit {dauer(alter, true)}
            </h1>
            <p class="betrag" data-test="netto">
              {euro(e.netto)}
            </p>
            <p class="betrag-text">
              netto im Monat, in heutigen Werten. Brutto sind es <strong>{euro(e.brutto)}</strong>.
            </p>
          </div>
          <p class="satz">
            <strong>{bis > 0 ? `Noch ${dauer(bis)}` : 'Sie könnten sofort gehen'}</strong>
            {folge(e)}
          </p>
        </div>
        <Lebenslinie geburt={geburt(a)} berufsstart={monat(a.berufsstart, 7)} rente={e.beginn} />

        <div class="regler">
          <label for="alter">Rentenbeginn</label>
          <strong>{monatJahr(e.beginn)}</strong>
          <input
            id="alter"
            type="range"
            min={frueh}
            max={SPAETESTENS}
            step={1}
            value={alter}
            aria-valuetext={`mit ${dauer(alter, true)}, ${euro(e.netto)} netto im Monat`}
            style={{ '--anteil': anteil(alter, frueh, SPAETESTENS) }}
            onInput={(ev) => setAlter(Number(ev.currentTarget.value))}
          />
          <div class={auswahl.length === 4 ? 'marken vier' : 'marken'}>
            {auswahl.map(([m, text]) => (
              <button
                key={text}
                type="button"
                aria-pressed={alter === m}
                onClick={() => setAlter(m!)}
              >
                {text}
                <small>{alterKurz(m!)}</small>
              </button>
            ))}
          </div>
        </div>
      </section>

      <div class="raster">
        <Rentenluecke a={a} e={e} f={formular} aendere={aendere} heute={heute} />
        <Rechnung e={e} />
        <Vergleich a={a} e={e} heute={heute} frueh={frueh} regel={regel} setAlter={setAlter} />
        <Stellschrauben a={a} e={e} heute={heute} />
        <Reform a={a} e={e} />
        <Schritte a={a} e={e} heute={heute} />
      </div>

      <section class="abschluss" aria-label="Ergebnis behalten">
        {!beispiel && (
          <div class="gruppe">
            <Schalter
              id="merken"
              label="Angaben auf diesem Gerät merken"
              an={gemerkt}
              setze={merke}
              hilfe="Praktisch, wenn Sie nächstes Jahr wieder nachsehen. An gemeinsam genutzten Geräten besser auslassen."
            />
          </div>
        )}
        <div class="knoepfe">
          <button type="button" class="knopf leise" onClick={neu}>
            Neu beginnen
          </button>
          <button type="button" class="knopf" onClick={() => window.print()}>
            Drucken oder als PDF sichern
          </button>
        </div>
      </section>
    </main>
  );
}

const anteil = (n: number, von: number, bis: number) =>
  bis > von ? `${((n - von) / (bis - von)) * 100}%` : '0%';

function folge(e: Ergebnis): string {
  const f = e.zugang.faktor;
  const weg = WEGE[e.zugang.weg];
  if (f < 1) return `${weg}, dauerhaft um ${prozent(1 - f)} gekürzt.`;
  if (f > 1) return `Durch das Warten steigt Ihre Rente dauerhaft um ${prozent(f - 1)}.`;
  return `${weg}, ohne Abschlag.`;
}

function Rechnung({ e }: { e: Ergebnis }) {
  const zeile = (name: ComponentChildren, wert: string, klasse?: string) => (
    <div class={klasse}>
      <dt>{name}</dt>
      <dd>{wert}</dd>
    </div>
  );
  return (
    <Karte
      titel="So setzt sich Ihre Rente zusammen"
      quellen={['rwbestv', 'rechengroessen', 'bmg-beitraege', 'bundesrat', 'estg-32a', 'rvbericht']}
    >
      <dl class="posten">
        {zeile('Entgeltpunkte bis heute', zahl(e.punkteHeute))}
        {zeile('Entgeltpunkte bis zum Rentenbeginn', `+ ${zahl(e.punkte - e.punkteHeute)}`)}
        {zeile('Wert eines Punktes', euroCent(e.rentenwert))}
        {e.zugang.faktor !== 1 &&
          zeile(
            e.zugang.faktor < 1 ? 'Abschlag' : 'Zuschlag',
            `${e.zugang.faktor < 1 ? '− ' : '+ '}${prozent(Math.abs(1 - e.zugang.faktor))}`,
          )}
        {zeile('Bruttorente', euro(e.brutto), 'summe')}
        {zeile('Krankenversicherung', euroDifferenz(-e.krankenkasse))}
        {zeile('Pflegeversicherung', euroDifferenz(-e.pflege))}
        {zeile('Einkommensteuer', euroDifferenz(-e.steuer))}
        {zeile('Nettorente', euro(e.netto), 'summe')}
      </dl>
      {e.bruttoSpaeter > e.brutto * 1.02 && (
        <p class="klein-text">
          Auf dem Bescheid stünden {jahrVon(e.beginn)} rund {euro(e.bruttoSpaeter)} brutto, wenn die
          Renten jedes Jahr um {prozent(werte.rentensteigerung.proJahr)} steigen. Auch die Preise
          werden dann höher sein.
        </p>
      )}
    </Karte>
  );
}

interface VergleichProps {
  a: Angaben;
  e: Ergebnis;
  heute: number;
  frueh: number;
  regel: number;
  setAlter: (n: number) => void;
}

function Vergleich({ a, e, heute, frueh, regel, setAlter }: VergleichProps) {
  const alle = useMemo(() => {
    const liste: Ergebnis[] = [];
    for (let x = Math.ceil(frueh / 12) * 12; x <= SPAETESTENS; x += 12) {
      const r = berechne(a, x, heute);
      if (r) liste.push(r);
    }
    return liste;
  }, [a, heute, frueh]);
  const hoechste = Math.max(...alle.map((r) => r.brutto), 1);

  const gegen = berechne(a, e.alter === regel ? frueh : Math.max(regel, frueh), heute)!;
  const [vorher, nachher] = gegen.alter < e.alter ? [gegen, e] : [e, gegen];
  const gleich = gleichstand(vorher, nachher);

  return (
    <Karte
      titel="Früher oder später gehen?"
      quellen={['sgb6-77', 'sgb6-235', 'sgb6-236', 'sgb6-236b']}
      text="Bruttorente im Monat nach Alter beim Rentenbeginn"
    >
      <div class="saeulen" role="group" aria-label="Rentenbeginn wählen">
        {alle.map((r) => (
          <button
            key={r.alter}
            type="button"
            aria-pressed={r.alter === e.alter}
            aria-label={`Mit ${r.alter / 12}: ${euro(r.brutto)} brutto im Monat`}
            onClick={() => setAlter(r.alter)}
          >
            <span class="saeulen-wert">{ganzzahl(r.brutto)}</span>
            <span class="saeule" style={{ '--anteil': r.brutto / hoechste }} />
            <span class="saeulen-alter">{r.alter / 12}</span>
          </button>
        ))}
      </div>
      {gleich !== null && (
        <p class="klein-text">
          Beginn mit {alterKurz(vorher.alter)} oder {alterKurz(nachher.alter)}?{' '}
          {gleich <= 95 * 12
            ? `Wer später geht, hat mit etwa ${Math.round(gleich / 12)} Jahren insgesamt mehr Rente bekommen. Werden Sie älter, lohnt sich das Warten.`
            : 'Das Warten bringt hier in der Summe kaum mehr Rente, weil der frühere Beginn ohne oder mit wenig Abschlag möglich ist.'}{' '}
          Ihr Gehalt in der Zwischenzeit ist nicht eingerechnet.
        </p>
      )}
    </Karte>
  );
}

function Stellschrauben({ a, e, heute }: { a: Angaben; e: Ergebnis; heute: number }) {
  const zeilen: { text: string; detail: string; plus: number }[] = [];
  const vergleiche = (text: string, detail: string, r: Ergebnis | null) => {
    if (r && Math.abs(r.netto - e.netto) >= 1)
      zeilen.push({ text, detail, plus: r.netto - e.netto });
  };
  const kuenftig = e.beginn > heute;
  if (e.alter + 12 <= SPAETESTENS) {
    vergleiche(
      'Ein Jahr länger arbeiten',
      `Rentenbeginn mit ${alterKurz(e.alter + 12)}`,
      berechne(a, e.alter + 12, heute),
    );
  }
  vergleiche(
    'Ein Jahr früher gehen',
    `Rentenbeginn mit ${alterKurz(e.alter - 12)}`,
    e.beginn - 12 > heute ? berechne(a, e.alter - 12, heute) : null,
  );
  if (kuenftig && a.bruttoJahr > 0) {
    vergleiche(
      '10 Prozent mehr Gehalt',
      `${euro(a.bruttoJahr * 1.1)} im Jahr, ab jetzt`,
      berechne(a, e.alter, heute, 1.1),
    );
    vergleiche(
      'Auf 80 Prozent reduzieren',
      `${euro(a.bruttoJahr * 0.8)} im Jahr, ab jetzt`,
      berechne(a, e.alter, heute, 0.8),
    );
  }
  const ausgleich = ausgleichszahlung(e, heute);
  const grenze = jahreswerte(heute).beitragsbemessungRente;
  return (
    <Karte
      titel="Was Sie noch ändern können"
      quellen={['sgb6-70', 'sgb6-77', 'sgb6-187a']}
      text={`Wirkung auf Ihre Nettorente im Monat, Beginn mit ${alterKurz(e.alter)}`}
    >
      <ul class="hebel">
        {zeilen.map((z) => (
          <li key={z.text}>
            <span>
              {z.text}
              <small>{z.detail}</small>
            </span>
            <strong class={z.plus < 0 ? 'minus' : 'plus'}>{euroDifferenz(z.plus)}</strong>
          </li>
        ))}
        {kuenftig && a.bruttoJahr >= grenze && (
          <li class="hinweis">
            Gehalt über {euro(grenze)} im Jahr bringt keine weiteren Rentenpunkte.
          </li>
        )}
        {ausgleich > 0 && kuenftig && (
          <li>
            <span>
              Abschlag ausgleichen
              <small>
                Einmalig oder in Raten etwa {euro(ausgleich)}, möglich ab 50 Jahren. Danach fällt
                die Kürzung weg.
              </small>
            </span>
            <strong class="plus">
              {euroDifferenz(e.brutto / e.zugang.faktor - e.brutto)} brutto
            </strong>
          </li>
        )}
      </ul>
    </Karte>
  );
}

function Reform({ a, e }: { a: Angaben; e: Ergebnis }) {
  const r = reformvergleich(a, e);
  const regel = regelaltersgrenze(a.geburtsjahr);
  const verschiebung = r.regelaltersgrenze - regel;
  let text: ComponentChildren;
  if (r.brutto === null) {
    text = `Ein Rentenbeginn mit ${dauer(e.alter, true)} wäre für Ihren Jahrgang nicht mehr möglich.`;
  } else if (Math.round(r.differenz) === 0) {
    text = `An Ihrer Rente mit ${dauer(e.alter, true)} würden die Pläne nichts ändern.`;
  } else {
    text = (
      <>
        Mit {dauer(e.alter, true)} bekämen Sie <strong>{euro(r.brutto)}</strong> statt{' '}
        {euro(e.brutto)} brutto, also {euroDifferenz(r.differenz)} im Monat.
      </>
    );
  }
  return (
    <Karte
      titel="Was die Rentenreform für Sie ändern könnte"
      quellen={['refe', 'faktenpapier', 'kompromiss']}
    >
      <p class="entwurf">Geplant, noch nicht beschlossen. Stand {monatJahr(monat(2026, 12))}</p>
      <p class="aussage">{text}</p>
      <dl class="posten">
        <div>
          <dt>Regelaltersgrenze heute</dt>
          <dd>{alterKurz(regel)}</dd>
        </div>
        <div>
          <dt>Nach den Plänen etwa</dt>
          <dd>{alterKurz(r.regelaltersgrenze)}</dd>
        </div>
      </dl>
      <p class="klein-text">
        {verschiebung > 0
          ? 'Ab Jahrgang 1968 soll die Altersgrenze der Lebenserwartung folgen. Der genaue Wert steht erst später fest. '
          : 'Ihre Regelaltersgrenze bliebe unverändert. '}
        Die Beträge oben auf der Seite rechnen mit geltendem Recht.
      </p>
    </Karte>
  );
}

function Schritte({ a, e, heute }: { a: Angaben; e: Ergebnis; heute: number }) {
  const alterJetzt = heute - geburt(a);
  const jahre = versicherungsjahre(a, e.beginn);
  const tipps: { titel: string; text: string; url: string; link: string }[] = [];
  const DRV = 'https://www.deutsche-rentenversicherung.de/';
  if (e.beginn - heute <= 12) {
    tipps.push({
      titel: 'Rente beantragen',
      text: 'Die Rente kommt nicht automatisch. Stellen Sie den Antrag etwa drei Monate vor dem gewünschten Beginn.',
      url: 'https://www.deutsche-rentenversicherung.de/rentenantrag',
      link: 'So geht der Rentenantrag',
    });
  }
  if (a.punkte === null) {
    tipps.push({
      titel: 'Entgeltpunkte nachsehen',
      text: 'Ihre Punkte sind geschätzt. Mit der Zahl aus Ihrer Renteninformation wird das Ergebnis deutlich genauer.',
      url: DRV,
      link: 'Renteninformation anfordern',
    });
  }
  if (a.kinder > 0 && a.erziehung) {
    tipps.push({
      titel: 'Erziehungszeiten prüfen',
      text:
        a.geburtsjahr <= 1975
          ? 'Sind alle Kinder im Rentenkonto eingetragen? Für Kinder, die vor 1992 geboren sind, zählt ab 2027 ein halbes Jahr mehr. Ausgezahlt wird es ab 2028.'
          : 'Sind alle Kinder im Rentenkonto eingetragen? Erziehungszeiten zählen erst, wenn sie beantragt sind.',
      url: 'https://www.deutsche-rentenversicherung.de/muetterrente',
      link: 'Mehr zu Erziehungszeiten',
    });
  }
  if (alterJetzt >= 43 * 12) {
    tipps.push({
      titel: 'Rentenkonto klären',
      text: `Bis ${jahrVon(e.beginn)} kommen Sie nach Ihren Angaben auf rund ${Math.floor(jahre)} Versicherungsjahre. Fehlende Zeiten lassen sich leichter nachweisen, solange Unterlagen noch da sind.`,
      url: DRV,
      link: 'Zur Rentenversicherung',
    });
  } else {
    tipps.push({
      titel: 'Früh anfangen',
      text: `Bis zu Ihrem Rentenbeginn bleiben ${dauer(Math.max(0, e.beginn - heute))}. Je länger Geld angelegt ist, desto kleiner darf die Sparrate sein.`,
      url: DRV,
      link: 'Kostenlose Beratung finden',
    });
  }
  return (
    <Karte titel="Ihre nächsten Schritte" quellen={['sgb6-109', 'drv-erziehung', 'muetterrente']}>
      <ol class="tipps">
        {tipps.map((t) => (
          <li key={t.titel}>
            <h3>{t.titel}</h3>
            <p>{t.text}</p>
            <a href={t.url} target="_blank" rel="noopener noreferrer">
              {t.link}
            </a>
          </li>
        ))}
      </ol>
    </Karte>
  );
}
