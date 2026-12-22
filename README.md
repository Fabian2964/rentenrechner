# Rentenrechner

Ein persönlicher Rechner zur gesetzlichen Rente. In vier Schritten zeigt er, wann jemand in Rente gehen kann, wie viel netto bleibt und was sich noch ändern lässt.

- Rentenbeginn stufenlos wählen, vom frühesten Termin bis 70
- Brutto, Abzüge und Netto in heutigen Werten
- Wirkung von längerer Arbeit, Teilzeit, mehr Gehalt und Ausgleichszahlungen
- Rentenlücke zum gewohnten Lebensstandard, mit Sparplan, weiteren Renten und Erspartem
- Vergleich mit der geplanten Rentenreform, als Entwurf gekennzeichnet

**[Rentenrechner öffnen](https://fabian2964.github.io/rentenrechner/)**

Alle Angaben bleiben im Browser. Es gibt keinen Server, keine Cookies und keine Statistik. Eine Inhaltsrichtlinie sperrt im fertigen Build jede Verbindung nach außen.

## Starten

```bash
npm install
npm run dev
```

| Befehl               | Zweck                                                 |
| -------------------- | ----------------------------------------------------- |
| `npm test`           | Rechenkern prüfen                                     |
| `npm run test:e2e`   | Bedienung, Barrierefreiheit und schmale Handys prüfen |
| `npm run build`      | Auslieferung nach `dist/`                             |
| `npm run check:data` | Prüfen, ob die Rechengrößen noch aktuell sind         |

Vor dem ersten `test:e2e` einmal `npx playwright install chromium` ausführen.

## Aufbau

- `src/data/` enthält die Rechengrößen mit Stand und Quellen.
- `src/rechnen/` enthält den Rechenkern ohne Bezug zur Oberfläche.
- `src/ui/` enthält die Oberfläche in Preact.

Wie die Werte aktuell bleiben, steht in [docs/werte-aktualisieren.md](docs/werte-aktualisieren.md).

## Veröffentlichen

Jeder Stand auf `main`, der die Prüfung besteht, erscheint automatisch auf GitHub Pages. Diese Seite ist für alle frei zugänglich.

## Einbinden

`dist/` besteht aus statischen Dateien und läuft in jedem Verzeichnis. Eine Zugangsbeschränkung gehört auf den Server, der diese Dateien ausliefert. Im Browser allein ließe sie sich umgehen.

In einem iframe meldet der Rechner seine Höhe, sonst nichts:

```js
addEventListener('message', (e) => {
  if (e.source === rahmen.contentWindow && e.data?.typ === 'rentenrechner:hoehe') {
    rahmen.style.height = `${e.data.hoehe}px`;
  }
});
```

## Grenzen

Das Ergebnis ist eine Schätzung. Die Annahmen stehen im Rechner unter „So rechnet dieser Rentenrechner“.
