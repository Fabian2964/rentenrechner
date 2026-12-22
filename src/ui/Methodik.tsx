import { belege } from '../data/belege';
import { heutigerMonat, jahreswerte, werte } from '../data/werte';
import { datum, euro, prozent } from './format';
import { Verweise } from './Quellen';

/** Rechenweg, Annahmen und Belege. Steht unter jedem Ergebnis. */
export function Methodik() {
  const w = jahreswerte(heutigerMonat());
  return (
    <footer class="methodik">
      <details>
        <summary>Alle Angaben und ihre Quellen</summary>
        <p>Zuletzt geprüft am {datum(werte.stand)}.</p>
        <dl class="belege">
          {belege().map((b) => (
            <div key={b.angabe}>
              <dt>{b.angabe}</dt>
              <dd>
                {b.wert}
                <small>
                  <Verweise ids={b.quellen} />
                </small>
              </dd>
            </div>
          ))}
        </dl>
      </details>
      <details>
        <summary>So rechnet dieser Rentenrechner</summary>
        <p>
          Bruttorente = Entgeltpunkte × Zugangsfaktor × aktueller Rentenwert. Ein Jahr mit dem
          Durchschnittsentgelt von {euro(w.durchschnittsentgelt)} bringt einen Punkt. Gehalt über{' '}
          {euro(w.beitragsbemessungRente)} im Jahr zählt nicht mit.
        </p>
        <h2>Unsere Annahmen</h2>
        <p>Diese Punkte sind Vereinfachungen und keine amtlichen Angaben.</p>
        <ul>
          <li>
            Ihr Gehalt entwickelt sich bis zur Rente wie der Durchschnitt. Geschätzte Punkte beruhen
            auf dem früheren Gehalt, das Sie angeben, sonst auf dem heutigen. Alle Beträge gelten in
            heutigen Werten. Der Berufsstart zählt ab der Mitte des Jahres.
          </li>
          <li>
            Netto: gesetzlich pflichtversichert, alleinstehend, ohne weitere Einkünfte und ohne
            Kirchensteuer, mit durchschnittlichem Zusatzbeitrag von {prozent(w.krankenkasseZusatz)}.
            Nachlässe in der Pflegeversicherung für Kinder unter 25 Jahren sind nicht eingerechnet.
          </li>
          <li>
            Für die Steuer gilt der Tarif {werte.steuertarif.gueltigAb}, weil ein neuer noch nicht
            beschlossen ist.
          </li>
          <li>
            Bei der Schätzung zählen Erziehungszeiten voll. Wer in dieser Zeit gut verdient hat,
            bekommt wegen einer gesetzlichen Höchstgrenze weniger Punkte.
          </li>
          <li>
            Wer am Ersten eines Monats geboren ist, kann einen Monat früher in Rente gehen als hier
            angezeigt.
          </li>
          <li>
            Die Rentensteigerung von {prozent(werte.rentensteigerung.proJahr)} gilt laut
            Bundesregierung im Schnitt bis {werte.rentensteigerung.bis}. Für spätere Jahre schreiben
            wir sie fort.
          </li>
          <li>
            Bei der Rentenreform sind Werte zwischen den genannten Jahren gleichmäßig geschätzt.
          </li>
          <li>
            Rentenlücke: Bedarf und Renten steigen mit den Preisen, angenommen sind{' '}
            {prozent(werte.inflation)} im Jahr. Weitere Renten rechnen wir vom Rentenbeginn auf
            heutige Kaufkraft um. Erspartes und Sparraten bringen vor und nach dem Rentenbeginn
            dieselbe Rendite. Die Sparrate bleibt gleich, die Auszahlung steigt mit den Preisen, und
            am Ende ist das Geld aufgebraucht.
          </li>
          <li>
            Das geschätzte Nettogehalt gilt für Steuerklasse I, gesetzlich versichert, ohne
            Kirchensteuer. In anderen Steuerklassen weicht es deutlich ab.
          </li>
          <li>
            Nicht enthalten sind Grundrentenzuschlag, Versorgungsausgleich, knappschaftliche Zeiten
            und zusätzliche Punkte aus der Mütterrente III.
          </li>
        </ul>
      </details>
      <p>
        Stand der Werte: {datum(werte.stand)}. Das Ergebnis ist eine Schätzung und ersetzt weder den
        Rentenbescheid noch eine Beratung.
      </p>
    </footer>
  );
}
