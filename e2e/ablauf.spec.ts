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
