import type { ComponentChildren } from 'preact';
import { jahrVon, werte } from '../data/werte';
import { SPAETESTENS } from '../rechnen/altersgrenzen';
import { inHeutigemGeld, sparplan, sparrate } from '../rechnen/planung';
import { berechne, type Ergebnis } from '../rechnen/rente';
import type { Angaben } from '../rechnen/typen';
import { Segmente, Textfeld } from './bausteine';
import { alsPlan, ordneBetrag, type Bedarf, type Formular } from './formular';
import { alterKurz, euro, ganzzahl, prozent } from './format';
import { Karte } from './Karte';

interface Props {
  a: Angaben;
  e: Ergebnis;
  f: Formular;
  aendere: (teil: Partial<Formular>) => void;
  heute: number;
}

const BEDARF: readonly (readonly [Bedarf, string])[] = [
  ['65', 'Sparsam'],
  ['80', 'Wie gewohnt'],
  ['100', 'Reichlich'],
];
/** Darunter ist eine Sparrate nicht mehr sinnvoll, dann zählt das Kapital. */
const MINDESTENS_SPAREN = 24;

export function Rentenluecke({ a, e, f, aendere, heute }: Props) {
  const plan = alsPlan(f, heute);
  return (
    <Karte
      titel="Reicht das für Ihr Leben?"
      klasse="breit"
      quellen={['finanztip-luecke', 'test-luecke', 'vorsorge-luecke', 'ezb', 'sterbetafel']}
    >
      <div class="luecke">
        <Antwort a={a} e={e} f={f} plan={plan} heute={heute} />
        <div class="luecke-eingaben">
          <p class="luecke-frage" aria-hidden="true">
            So möchte ich im Ruhestand leben
          </p>
          <Segmente
            name="bedarf"
            legende="So möchte ich im Ruhestand leben"
            wert={f.bedarf}
            optionen={BEDARF}
            setze={(bedarf) => aendere({ bedarf })}
          />
          <Textfeld
            id="netto"
            label="Mein Netto heute"
            wert={f.netto}
            setze={(netto) => aendere({ netto })}
            ordne={ordneBetrag}
            art="numeric"
            einheit="€"
            platzhalter={plan.geschaetzt === null ? 'Im Monat' : ganzzahl(plan.geschaetzt)}
            hilfe={
              plan.geschaetzt === null
                ? 'Im Monat, von Ihrer Gehaltsabrechnung.'
                : `Aus Ihrem Gehalt geschätzt: ${euro(plan.geschaetzt)} im Monat. Genauer ist die Zahl auf Ihrer Abrechnung.`
            }
            fehler={plan.fehler.netto}
          />
          <Textfeld
            id="zusatzrente"
            label="Weitere Renten im Monat"
            wert={f.zusatzrente}
            setze={(zusatzrente) => aendere({ zusatzrente })}
            ordne={ordneBetrag}
            art="numeric"
            einheit="€"
            platzhalter="0"
            hilfe="Betriebsrente und private Rente nach Abzügen, wie in Ihren Mitteilungen."
            fehler={plan.fehler.zusatzrente}
          />
          <Textfeld
            id="erspartes"
            label="Schon gespart"
            wert={f.erspartes}
            setze={(erspartes) => aendere({ erspartes })}
            ordne={ordneBetrag}
            art="numeric"
            einheit="€"
            platzhalter="0"
            hilfe="Nur, was für den Ruhestand gedacht ist."
            fehler={plan.fehler.erspartes}
          />
          <Regler
            id="rendite"
            label="Rendite im Jahr"
            wert={f.rendite}
            min={0}
            max={7}
            schritt={0.5}
            anzeige={prozent(f.rendite / 100)}
            setze={(rendite) => aendere({ rendite })}
          />
          <Regler
            id="reicht-bis"
            label="Geld reicht bis"
            wert={f.reichtBis}
            min={80}
            max={100}
            schritt={1}
            anzeige={`${f.reichtBis} Jahre`}
            setze={(reichtBis) => aendere({ reichtBis })}
          />
        </div>
      </div>
      <p class="klein-text">
        Eigene Modellrechnung mit {prozent(werte.inflation)} Inflation. Die Rendite gilt nach Kosten
        und Steuern und ist nicht garantiert. Mit 65 haben Männer im Schnitt noch 18 Jahre vor sich,
        Frauen 21.
      </p>
    </Karte>
  );
}

function Antwort({
  a,
  e,
  f,
  plan,
  heute,
}: Omit<Props, 'aendere'> & { plan: ReturnType<typeof alsPlan> }) {
  if (plan.netto === null) {
    return (
      <p class="aussage">
        Tragen Sie Ihr heutiges Netto ein. Dann sehen Sie, wie viel im Ruhestand fehlt und welche
        Sparrate die Lücke schließt.
      </p>
    );
  }
  const bedarf = (plan.netto * Number(f.bedarf)) / 100;
  const rendite = f.rendite / 100;
  const rechne = (r: Ergebnis) => {
    const bis = Math.max(0, r.beginn - heute);
    const zusatz = inHeutigemGeld(plan.zusatzrente, bis);
    return {
      bis,
      zusatz,
      ...sparplan({
        bedarf: bedarf - r.netto - zusatz,
        monateBisRente: bis,
        alter: r.alter,
        reichtBis: f.reichtBis,
        rendite,
        erspartes: plan.erspartes,
      }),
    };
  };
  const s = rechne(e);
  const rate = sparrate(s.kapitalSpaeter, s.bis, rendite);
  const fehlt = Math.round(s.luecke) > 0;
  const spart = fehlt && rate !== null && s.bis >= MINDESTENS_SPAREN;

  const wege: { text: string; detail: string; wert: string }[] = [];
  const spaeter = e.alter + 12 <= SPAETESTENS ? berechne(a, e.alter + 12, heute) : null;
  if (fehlt && spaeter) {
    const n = rechne(spaeter);
    const r = sparrate(n.kapitalSpaeter, n.bis, rendite);
    if (r !== null) {
      wege.push({
        text: 'Ein Jahr länger arbeiten',
        detail: `Rentenbeginn mit ${alterKurz(spaeter.alter)}`,
        wert: spart ? euro(r) : `${euro(n.luecke)} Lücke`,
      });
    }
  }
  if (spart) {
    wege.unshift({
      text: 'Ab jetzt sparen',
      detail: `Gleichbleibend bis ${jahrVon(e.beginn)}`,
      wert: euro(rate),
    });
    wege.push({
      text: 'Klein anfangen, jedes Jahr mehr',
      detail: `Rate steigt jährlich um ${prozent(werte.inflation)}`,
      wert: `ab ${euro(sparrate(s.kapitalSpaeter, s.bis, rendite, { steigt: werte.inflation })!)}`,
    });
    if (s.bis >= 60 + MINDESTENS_SPAREN) {
      wege.push({
        text: 'Erst in fünf Jahren beginnen',
        detail: 'Warten macht es teurer',
        wert: euro(sparrate(s.kapitalSpaeter, s.bis, rendite, { warten: 60 })!),
      });
    }
  }

  const teile = [
    ['gesetzlich', 'Gesetzliche Rente', e.netto],
    ['zusatz', 'Weitere Renten, heutige Kaufkraft', s.zusatz],
    ['erspartes', 'Aus Erspartem', s.ausErspartem],
    ['fehlt', 'Es fehlen', s.luecke],
  ] as const;
  const summe = Math.max(bedarf, e.netto + s.zusatz);

  return (
    <>
      <div class="luecke-antwort">
        <div aria-live="polite">
          <Zahl
            text={fehlt ? 'Im Monat fehlen Ihnen' : 'Ihr Bedarf ist gedeckt'}
            wert={fehlt ? euro(s.luecke) : euro(bedarf)}
            test="luecke"
          />
          <p class="aussage">
            {!fehlt ? (
              <>
                Für den gewählten Lebensstandard müssen Sie nach dieser Rechnung nichts zusätzlich
                sparen.
              </>
            ) : spart ? (
              <>
                Mit <strong data-test="rate">{euro(rate)}</strong> im Monat ab jetzt schließen Sie
                die Lücke.
              </>
            ) : (
              <>
                Dafür brauchen Sie zum Rentenbeginn zusätzlich etwa{' '}
                <strong>{euro(rund(s.kapitalSpaeter))}</strong>.
              </>
            )}
          </p>
        </div>
        <div class="schichten" aria-hidden="true">
          {teile.map(([art, , n]) =>
            Math.round(n) > 0 ? (
              <i key={art} class={art} style={{ width: `${(n / summe) * 100}%` }} />
            ) : null,
          )}
        </div>
        <dl class="posten schicht-werte">
          <div class="summe">
            <dt>Ihr Bedarf, {f.bedarf}&nbsp;% vom Netto</dt>
            <dd>{euro(bedarf)}</dd>
          </div>
          {teile.map(([art, name, n]) =>
            Math.round(n) > 0 ? (
              <div key={art}>
                <dt class={art}>{name}</dt>
                <dd>{euro(n)}</dd>
              </div>
            ) : null,
          )}
        </dl>
      </div>
      <div class="luecke-wege">
        {wege.length > 0 && (
          <>
            <h3>{spart ? 'Ihr Sparplan im Vergleich' : 'So wird die Lücke kleiner'}</h3>
            <ul class="hebel">
              {wege.map((w) => (
                <li key={w.text}>
                  <span>
                    {w.text}
                    <small>{w.detail}</small>
                  </span>
                  <strong>{w.wert}</strong>
                </li>
              ))}
            </ul>
          </>
        )}
        {spart && (
          <p class="klein-text">
            Ihr Sparziel: rund {euro(rund(s.kapitalSpaeter))} bis {jahrVon(e.beginn)}. Das
            entspricht heute etwa {euro(rund(s.kapital))}.
          </p>
        )}
      </div>
    </>
  );
}

/** Kapital auf Tausender, damit die Zahl nicht genauer wirkt, als sie ist. */
const rund = (n: number) => (n < 10_000 ? Math.ceil(n / 100) * 100 : Math.round(n / 1000) * 1000);

const Zahl = ({ text, wert, test }: { text: ComponentChildren; wert: string; test: string }) => (
  <p class="luecke-zahl">
    {text}
    <strong data-test={test}>{wert}</strong>
  </p>
);

interface ReglerProps {
  id: string;
  label: string;
  wert: number;
  min: number;
  max: number;
  schritt: number;
  anzeige: string;
  setze: (n: number) => void;
}

const Regler = (p: ReglerProps) => (
  <div class="rendite">
    <label for={p.id}>{p.label}</label>
    <strong>{p.anzeige}</strong>
    <input
      id={p.id}
      type="range"
      min={p.min}
      max={p.max}
      step={p.schritt}
      value={p.wert}
      style={{ '--anteil': `${((p.wert - p.min) / (p.max - p.min)) * 100}%` }}
      aria-valuetext={p.anzeige}
      onInput={(ev) => p.setze(Number(ev.currentTarget.value))}
    />
  </div>
);
