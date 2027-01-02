import { test, expect, type Page } from '@playwright/test';
import { button, form, queue, saved } from './helpers';
import type { UploadStatus } from '../src/lib/types';

const receipt = {
  receipt_id: 'AbCdEfGhIjKlMnOpQr_0-9',
  received_at: '2026-12-31T04:00:00Z',
  triage_state: 'received',
};

test('C28: two tabs and a lost reply use one operation', async ({ page, context }) => {
  const requests: import('@playwright/test').Request[] = [];
  await context.route('**/api/v1/reports', async (route) => {
    expect(route.request().url()).toBe('http://127.0.0.1:4173/api/v1/reports');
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

async function startPhotos(page: Page, count = 1) {
  const calls: string[] = [];
  let status: UploadStatus;
  let release!: () => void;
  const reservation = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/api/v1/reports', (route) => route.fulfill({ status: 201, json: receipt }));
  await page.route(/\/api\/v1\/reports\/[^/]+\/evidence(?:\/.*)?$/, async (route) => {
    const req = route.request();
    const action = req.url().endsWith('/complete') ? 'complete' : req.method();
    calls.push(action);
    if (action === 'POST') {
      const input = req.postDataJSON();
      status = {
        client_evidence_id: input.client_evidence_id,
        state: 'reserved',
        expires_at: '2027-01-01T00:00:00Z',
        received_bytes: 0,
      };
      await reservation;
    } else if (action === 'PUT') {
      status = { ...status, state: 'transferred', received_bytes: req.postDataBuffer()!.length };
    } else if (action === 'complete') {
      status = { ...status, state: 'quarantined' };
    }
    await route.fulfill({ json: status });
  });
  await form(page);
  await page.locator('input[type=file]').evaluate(async (input: HTMLInputElement, n) => {
    const canvas = document.createElement('canvas');
    const selection = new DataTransfer();
    for (let i = 0; i < n; i++) {
      canvas.width = 16 + i;
      const image = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
      if (!image) throw new Error('Could not create test image');
      selection.items.add(new File([image], 'fictional-' + i + '.png', { type: 'image/png' }));
    }
    input.files = selection.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, count);
  await expect(page.locator('.photo-thumb')).toHaveCount(count);
  await queue(page);
  await button(page, /Send now/i).click();
  await expect.poll(() => calls.slice()).toEqual(['POST']);
  const finish = async () => {
    release();
    await expect
      .poll(() =>
        page.evaluate(async () =>
          (await navigator.locks.query()).held?.some((lock) =>
            lock.name?.startsWith('resolba-send-'),
          ),
        ),
      )
      .toBe(false);
  };
  return { calls, finish };
}

async function savedCounts(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open('resolba-device-db');
      request.onsuccess = () => resolve(request.result);
    });
    const stores = ['outbox', 'evidence_blobs'];
    const tx = db.transaction(stores);
    const counts = await Promise.all(
      stores.map(
        (name) =>
          new Promise<number>((resolve) => {
            const request = tx.objectStore(name).count();
            request.onsuccess = () => resolve(request.result);
          }),
      ),
    );
    db.close();
    return counts;
  });
}

test('C29: an empty completion response keeps the photo until a verified retry', async ({
  page,
}) => {
  const { finish, calls } = await startPhotos(page);
  await page.route('**/evidence/*/complete', (route) => route.fulfill({ json: {} }), { times: 1 });
  await finish();
  await expect(page.getByText('Upload failed')).toBeVisible();
  expect(await savedCounts(page)).toEqual([1, 1]);
  await button(page, /Retry photo upload/i).click();
  await expect(page.locator('.photo-item').getByText(/Photo received for review/i)).toBeVisible();
  await expect.poll(() => savedCounts(page)).toEqual([0, 0]);
  expect(calls).toEqual(['POST', 'PUT', 'GET', 'complete']);
});

test('C29: dismissing a second photo during upload removes it permanently', async ({ page }) => {
  const { finish, calls } = await startPhotos(page, 2);
  await button(page, /Continue without it/i).click();
  await expect(page.locator('.photo-item')).toHaveCount(1);
  await finish();
  await expect(page.locator('.photo-item')).toHaveCount(1);
  expect(calls).toEqual(['POST', 'PUT', 'complete']);
  expect(await savedCounts(page)).toEqual([0, 0]);
});

test('C29: clearing the session during reservation prevents photo transmission', async ({
  page,
}) => {
  const { finish, calls } = await startPhotos(page);
  await button(page, /Clear this session/i).click();
  await button(page, /Clear tab and delete local device data/i).click();
  await expect(page.getByLabel(/Where did you see it/i)).toBeEditable();
  await finish();
  expect(calls).toEqual(['POST']);
  expect(await savedCounts(page)).toEqual([0, 0]);
});
