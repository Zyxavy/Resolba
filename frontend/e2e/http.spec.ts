import { test, expect } from '@playwright/test';
import { button, form, queue, saved } from './helpers';

test('C28: two tabs and a lost reply use one operation', async ({ page, context }) => {
  const requests: import('@playwright/test').Request[] = [];
  const receipt = {
    receipt_id: 'AbCdEfGhIjKlMnOpQr_0-9',
    received_at: '2026-12-31T04:00:00Z',
    triage_state: 'received',
  };
  await context.route('**/api/v1/reports', async (route) => {
    requests.push(route.request());
    if (requests.length > 1) await route.fulfill({ status: 200, json: receipt });
  });
  await form(page);
  await queue(page);
  await button(page, /Send now/i).click();
  await expect.poll(() => requests.length).toBe(1);
  const other = await context.newPage();
  await other.goto('/');
  await saved(other);
  await button(other, /Check for receipt/i).click();
  await expect(other.getByText(/Another tab is checking/)).toBeVisible();
  expect(requests).toHaveLength(1);
  await page.close();
  await other.reload({ waitUntil: 'networkidle' });
  await saved(other);
  await button(other, /Check for receipt/i).click();
  await expect(other.getByTestId('receipt-id')).toHaveText(receipt.receipt_id);
  expect(requests.map((r) => r.headers()['intake-mode'])).toEqual(['submit', 'recover']);
  for (const header of ['idempotency-key', 'x-report-token']) {
    expect(
      Boolean(requests[0].headers()[header]) &&
        requests[0].headers()[header] === requests[1].headers()[header],
    ).toBe(true);
  }
  expect(requests[0].postData() === requests[1].postData()).toBe(true);
});

test('C26: malformed receipt keeps recovery available', async ({ page }) => {
  await page.route('**/api/v1/reports', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await form(page);
  await queue(page);
  await button(page, /Send now/i).click();
  await expect(button(page, /Check for receipt/i)).toBeVisible();
  await expect(page.getByTestId('receipt-id')).toHaveCount(0);
});

test('C41: retry deadline survives reload', async ({ page }) => {
  let requests = 0;
  await page.route('**/api/v1/reports', (r) => {
    requests++;
    return r.fulfill({
      status: 429,
      headers: { 'Retry-After': '300' },
      json: { code: 'intake_throttled', request_id: 'fictional', message: 'Wait' },
    });
  });
  await form(page);
  await queue(page);
  await button(page, /Send now/i).click();
  await expect(button(page, /Send now/i)).toBeDisabled();
  await saved(page);
  await expect(page.getByText(/Next foreground retry/)).toBeVisible();
  await page.reload({ waitUntil: 'networkidle' });
  await saved(page);
  await expect(button(page, /Send now/i)).toBeDisabled();
  expect(requests).toBe(1);
});
