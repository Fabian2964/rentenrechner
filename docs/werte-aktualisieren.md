# Werte aktualisieren

Alle Rechengrößen stehen in [`src/data/werte.json`](../src/data/werte.json). Am Code ändert sich dabei nichts.

| Wann                  | Was                                                               | Wo steht es                         |
| --------------------- | ----------------------------------------------------------------- | ----------------------------------- |
| Zum 1. Juli           | `rentenwerte`: neuer Eintrag mit `ab` und `euro`                  | Rentenwertbestimmungsverordnung     |
| Im Dezember           | `jahre`: neuer Block für das Folgejahr                            | Bundesregierung, Rentenversicherung |
| Bei neuem Steuertarif | `steuertarif`                                                     | § 32a Einkommensteuergesetz         |
| Bei neuer Freigrenze  | `solidaritaetszuschlag`                                           | § 3 Solidaritätszuschlaggesetz      |
| Im November           | `rentensteigerung`                                                | Rentenversicherungsbericht          |
| Bei Reformbeschlüssen | `src/rechnen/reform.ts`, danach `altersgrenzen.ts` und `rente.ts` | Bundesgesetzblatt                   |

Danach:

1. `stand` auf das heutige Datum und `pruefenBis` auf den nächsten Termin setzen.
2. Die Adresse unter `quellen` erneuern.
3. `npm test` ausführen. Tests, die feste Jahreswerte prüfen, an die neuen Werte anpassen.

`npm run check:data` meldet überfällige Werte. Der Workflow „Werte aktuell“ führt die Prüfung am Ersten jedes Monats aus. Ist der Prüftermin verstrichen, zeigt auch der Rechner selbst einen Hinweis.

## Offen im Dezember 2026

- **Steuertarif 2027:** noch nicht beschlossen. Der Rechner nutzt den Tarif 2026. Geplant ist ein Grundfreibetrag von 12.564 Euro.
- **Rentenreform:** noch nicht beschlossen. Der Rechner zeigt sie nur als gekennzeichneten Vergleich.
