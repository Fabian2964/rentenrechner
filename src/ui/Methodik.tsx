import { heutigerMonat, jahreswerte, werte } from '../data/werte';
import { datum, euro, prozent } from './format';

/** Annahmen und Quellen. Steht unter jedem Ergebnis. */
export function Methodik() {
  const w = jahreswerte(heutigerMonat());
  return (
    <footer class="methodik">
      <details>
        <summary>So rechnet dieser Rentenrechner</summary>
        <p>
          Bruttorente = Entgeltpunkte × Zugangsfaktor × aktueller Rentenwert. Ein Jahr mit dem
          Durchschnittsentgelt von {euro(w.durchschnittsentgelt)} bringt einen Punkt. Gehalt über{' '}
          {euro(w.beitragsbemessungRente)} im Jahr zählt nicht mit.
        </p>
        <ul>
          <li>
            Ihr Gehalt entwickelt sich bis zur Rente wie der Durchschnitt. Alle Beträge gelten in
            heutigen Werten.
          </li>
          <li>
            Abschlag: 0,3 Prozent je Monat vor der Altersgrenze. Zuschlag: 0,5 Prozent je Monat nach
            der Regelaltersgrenze.
          </li>
          <li>
            Netto: gesetzlich pflichtversichert, alleinstehend, ohne weitere Einkünfte und ohne
            Kirchensteuer. Krankenversicherung mit durchschnittlichem Zusatzbeitrag von{' '}
            {prozent(w.krankenkasseZusatz)}. Steuertarif {werte.steuertarif.gueltigAb}, weil ein
            neuer Tarif noch nicht beschlossen ist.
          </li>
          <li>
            Wer am Ersten eines Monats geboren ist, kann einen Monat früher in Rente gehen als hier
            angezeigt. Studienjahre zählen für die 35, aber nicht für die 45 Versicherungsjahre.
          </li>
          <li>
            Nicht enthalten sind Grundrentenzuschlag, Versorgungsausgleich, knappschaftliche Zeiten
            und Zusatzpunkte für Kinder, die schon in Ihrer Renteninformation stehen.
          </li>
        </ul>
        <h2>Quellen</h2>
        <ul>
          {werte.quellen.map((q) => (
            <li key={q.id}>
              <a href={q.url} target="_blank" rel="noopener noreferrer">
                {q.titel}
              </a>
            </li>
          ))}
        </ul>
      </details>
      <p>
        Stand der Werte: {datum(werte.stand)}. Das Ergebnis ist eine Schätzung und ersetzt weder den
        Rentenbescheid noch eine Beratung.
      </p>
    </footer>
  );
}
