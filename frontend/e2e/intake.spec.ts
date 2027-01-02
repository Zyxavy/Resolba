import { expect, test } from '@playwright/test';
import { button, form, queue, saved } from './helpers';

test('C03 C28: recover a committed report after losing the reply and reloading', async ({
  page,
}) => {
  let original = '';
  const modes: string[] = [];
  await page.route('**/api/v1/reports', async (route) => {
    modes.push(route.request().headers()['intake-mode']);
    const response = await route.fetch({ maxRedirects: 0 });
    expect(response.headers()['cache-control']).toBe('no-store');
    if (modes.length === 1) {
      expect(response.status()).toBe(201);
      original = (await response.json()).receipt_id;
      await route.abort('connectionreset');
      return;
    }
    expect(response.status()).toBe(200);
    await route.fulfill({ response });
  });
  await form(page);
  await queue(page);
  await button(page, /Send now/i).click();
  await expect(button(page, /Check for receipt/i)).toBeVisible();
  await page.reload({ waitUntil: 'networkidle' });
  await saved(page);
  await button(page, /Check for receipt/i).click();
  await expect(page.getByTestId('receipt-id')).toHaveText(original);
  expect(modes).toEqual(['submit', 'recover']);
});

test('C04 C26: track a shared-phone report and discard credentials on reload', async ({ page }) => {
  await form(page);
  await button(page, /Review report/i).click();
  await button(page, /^Send report$/i).click();
  await expect(page.getByTestId('receipt-id')).toBeVisible();
  await button(page, /Track this report/i).click();
  await button(page, /Check private status/i).click();
  await expect(page.getByText('Reviewed timeline')).toBeVisible();
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('link', { name: /Track a report/i }).click();
  await expect(page.getByLabel(/Private recovery code/i)).toHaveValue('');
  await expect(page.getByLabel(/Receipt reference/i)).toHaveValue('');
  await expect(page.getByText('Reviewed timeline')).toHaveCount(0);
  const privateEntries = await page.evaluate(async () => {
    const stores = await Promise.all((await caches.keys()).map((name) => caches.open(name)));
    const entries = await Promise.all(stores.map((store) => store.keys()));
    return entries.flat().filter((entry) => new URL(entry.url).pathname.startsWith('/api/')).length;
  });
  expect(privateEntries).toBe(0);
});
