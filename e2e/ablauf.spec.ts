import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const pruefeBarrieren = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
};
const pruefeBreite = async (page: Page) =>
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(0);

const weiter = (page: Page) => page.getByRole('button', { name: 'Weiter' }).click();

async function fuelleAus(page: Page) {
  await page.getByLabel('Vorname').fill('Lena');
  await page.getByLabel('Geburtsmonat').selectOption('Mai');
  await page.getByLabel('Geburtsjahr').selectOption('1988');
  await weiter(page);
  await page.getByLabel('Berufsstart').fill('2008');
  await page.getByLabel('Bruttogehalt im Jahr').fill('54.000');
  await weiter(page);
  await weiter(page);
  await page.getByRole('button', { name: 'Kinder: mehr' }).click();
  await page.getByRole('button', { name: 'Meine Rente zeigen' }).click();
}

for (const farbe of ['light', 'dark'] as const) {
  test(`führt barrierefrei bis zum Ergebnis (${farbe})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: farbe, reducedMotion: 'reduce' });
    await page.goto('/');
    await pruefeBarrieren(page);
    await fuelleAus(page);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Lena, das bleibt Ihnen mit 67 Jahren',
    );
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await expect(page.getByTestId('netto')).toHaveText(/^\d\.\d{3}\s€$/);
    await page.getByText('So rechnet dieser Rentenrechner').click();
    await page.getByText('Alle Angaben und ihre Quellen').click();
    await pruefeBarrieren(page);
    await pruefeBreite(page);
  });
}

test('nennt fehlende Angaben und springt zum ersten Feld', async ({ page }) => {
  await page.goto('/');
  await weiter(page);
  await expect(page.getByText('Bitte wählen Sie Ihr Geburtsjahr.')).toBeVisible();
  await expect(page.getByLabel('Geburtsmonat')).toBeFocused();
});

test('rechnet beim Verschieben des Rentenbeginns neu, auch per Tastatur', async ({ page }) => {
  await page.goto('/');
  await fuelleAus(page);
  const vorher = await page.getByTestId('netto').textContent();
  await page.getByLabel('Rentenbeginn', { exact: true }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByTestId('netto')).not.toHaveText(vorher!);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('66 Jahren und 11 Monaten');
});

test('merkt Angaben nur auf Wunsch', async ({ page }) => {
  await page.goto('/');
  await fuelleAus(page);
  await page.reload();
  await expect(page.getByText('Schritt 1 von 4')).toBeVisible();
  await fuelleAus(page);
  await page.getByLabel('Angaben auf diesem Gerät merken').click();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Lena');
  await page.getByRole('button', { name: 'Neu beginnen' }).click();
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test('passt bei jedem Schritt auf ein schmales Handy', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await pruefeBreite(page);
  await fuelleAus(page);
  await pruefeBreite(page);
});

test('zeichnet die Säulen maßstäblich', async ({ page }) => {
  await page.goto('/');
  await fuelleAus(page);
  const saeulen = await page.locator('.saeulen button').evaluateAll((alle) =>
    alle.map((b) => ({
      wert: Number(b.querySelector('.saeulen-wert')!.textContent!.replace('.', '')),
      hoehe: b.querySelector('.saeule')!.getBoundingClientRect().height,
    })),
  );
  const [erste, letzte] = [saeulen[0]!, saeulen.at(-1)!];
  expect(erste.hoehe / letzte.hoehe).toBeCloseTo(erste.wert / letzte.wert, 2);
});

test('blättert mit der Zurück-Taste des Browsers durch die Schritte', async ({ page }) => {
  await page.goto('/');
  await fuelleAus(page);
  await page.goBack();
  await expect(page.getByText('Schritt 4 von 4')).toBeVisible();
  await page.goBack();
  await expect(page.getByText('Schritt 3 von 4')).toBeVisible();
  await page.goForward();
  await page.goForward();
  await expect(page.getByTestId('netto')).toBeVisible();
});

test('zeigt nach „Neu beginnen“ per Zurück-Taste kein leeres Ergebnis', async ({ page }) => {
  await page.goto('/');
  await fuelleAus(page);
  await page.getByRole('button', { name: 'Neu beginnen' }).click();
  await page.goBack();
  await expect(page.getByText('Schritt 1 von 4')).toBeVisible();
});

test('führt beim Ändern direkt zurück und behält den gewählten Rentenbeginn', async ({ page }) => {
  await page.goto('/');
  await fuelleAus(page);
  await page.getByRole('button', { name: /Mit Zuschlag/ }).click();
  await page.getByRole('button', { name: 'Angaben ändern' }).click();
  await page.getByLabel('Vorname').fill('Lena M.');
  await page.getByRole('button', { name: 'Zum Ergebnis' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Lena M., das bleibt Ihnen mit 70 Jahren',
  );
});

test('behält eigene Eingaben, wenn zwischendurch das Beispiel offen war', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Vorname').fill('Lena');
  await page.getByRole('button', { name: 'Beispiel ansehen' }).click();
  await expect(page.getByText('Beispiel mit erfundenen Angaben')).toBeVisible();
  await page.getByRole('button', { name: 'Mit meinen Angaben rechnen' }).click();
  await expect(page.getByLabel('Vorname')).toHaveValue('Lena');
});

test('fragt ohne heutiges Gehalt nach dem früheren', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Geburtsmonat').selectOption('Mai');
  await page.getByLabel('Geburtsjahr').selectOption('1980');
  await weiter(page);
  await page.getByLabel('Berufsstart').fill('2000');
  await page.getByLabel('Bruttogehalt im Jahr').fill('0');
  await weiter(page);
  await weiter(page);
  await expect(page.getByText('brauchen wir Ihr früheres')).toBeVisible();
  await page.getByLabel('Früheres Gehalt im Schnitt').fill('36000');
  await weiter(page);
  await page.getByRole('button', { name: 'Meine Rente zeigen' }).click();
  await expect(page.getByTestId('netto')).not.toHaveText(/^0/);
});

test('sendet nichts nach außen', async ({ page }) => {
  const fremd: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith('http://localhost:4173') && !r.url().startsWith('data:'))
      fremd.push(r.url());
  });
  await page.goto('/');
  await fuelleAus(page);
  expect(fremd).toEqual([]);
  const gesperrt = await page.evaluate(() =>
    fetch('/').then(
      () => false,
      () => true,
    ),
  );
  expect(gesperrt).toBe(true);
});

test('rechnet die Rentenlücke mit eigenen Angaben und behält sie', async ({ page }) => {
  await page.goto('/');
  await fuelleAus(page);
  const betrag = async (id: string) =>
    Number((await page.getByTestId(id).textContent())!.replace(/\D/g, ''));
  const luecke = await betrag('luecke');
  const rate = await betrag('rate');
  expect(luecke).toBeGreaterThan(0);
  await page.getByLabel('Reichlich').check();
  expect(await betrag('luecke')).toBeGreaterThan(luecke);
  await page.getByLabel('Wie gewohnt').check();
  await page.getByLabel('Schon gespart').fill('10000');
  expect(await betrag('rate')).toBeLessThan(rate);
  await page.getByLabel('Weitere Renten im Monat').fill('viel');
  await expect(page.getByText('Bitte geben Sie den Betrag im Monat ein')).toBeVisible();
  await page.getByLabel('Weitere Renten im Monat').fill('20000');
  await expect(page.getByText('Ihr Bedarf ist gedeckt')).toBeVisible();
  await pruefeBarrieren(page);

  await page.getByLabel('Angaben auf diesem Gerät merken').click();
  await page.getByLabel('Mein Netto heute').fill('3000');
  await page.reload();
  await expect(page.getByLabel('Mein Netto heute')).toHaveValue('3000');
  await expect(page.getByLabel('Schon gespart')).toHaveValue('10.000');
});
