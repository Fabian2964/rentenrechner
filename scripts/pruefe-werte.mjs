// Schlägt fehl, wenn Rechengrößen fehlen oder ihr Prüftermin verstrichen ist.
import { readFileSync } from 'node:fs';

const werte = JSON.parse(readFileSync(new URL('../src/data/werte.json', import.meta.url), 'utf8'));
const heute = new Date();
const probleme = [];

if (heute > new Date(`${werte.pruefenBis}T23:59:59`)) {
  probleme.push(`Prüftermin ${werte.pruefenBis} ist verstrichen.`);
}
if (!werte.jahre[heute.getFullYear()]) {
  probleme.push(`Rechengrößen für ${heute.getFullYear()} fehlen.`);
}
// Ab Dezember stehen die Werte des Folgejahres fest.
if (heute.getMonth() === 11 && !werte.jahre[heute.getFullYear() + 1]) {
  probleme.push(`Rechengrößen für ${heute.getFullYear() + 1} fehlen.`);
}

if (probleme.length) {
  console.error(`${probleme.join('\n')}\nSo geht es: docs/werte-aktualisieren.md`);
  process.exit(1);
}
console.log(`Werte sind aktuell (Stand ${werte.stand}, nächste Prüfung ${werte.pruefenBis}).`);
