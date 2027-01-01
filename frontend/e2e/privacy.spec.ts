import { test, expect } from '@playwright/test';
import { button, form, queue, save, saved } from './helpers';
async function outboxCount(page: import('@playwright/test').Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok) => {
      const q = indexedDB.open('resolba-device-db');
      q.onsuccess = () => ok(q.result);
    });
    const count = await new Promise<number>((ok) => {
      const q = db.transaction('outbox').objectStore('outbox').count();
      q.onsuccess = () => ok(q.result);
    });
    db.close();
    return count;
  });
}
test('retention after receipt', async ({ page: p }) => {
  await form(p);
  await queue(p);
  await button(p, /Send now/i).click();
  await expect(p.getByTestId('receipt-id')).toBeVisible();
  await p.reload({ waitUntil: 'networkidle' });
  await saved(p);
  await expect(button(p, /View receipt/i)).toHaveCount(0);
  expect(await outboxCount(p)).toBe(0);
});
test('clear from saved removes private text', async ({ page: p }) => {
  await form(p);
  await save(p);
  await saved(p);
  await button(p, /Clear all local data/i).click();
  await button(p, /Yes, clear all local data/i).click();
  await expect(p.locator('.count-pill')).toHaveCount(0);
  await p.locator('nav a[href="#/report"]').click();
  expect(await p.getByLabel(/Where did you see it/i).inputValue()).toBe('');
});
test('draft image survives edit', async ({ page: p }) => {
  await form(p);
  await p.locator('input[type=file]').evaluate(async (input: HTMLInputElement) => {
    const canvas = document.createElement('canvas');
    const image = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
    if (!image) throw new Error('Could not create the test image');
    const selection = new DataTransfer();
    selection.items.add(new File([image], 'fictional.png', { type: 'image/png' }));
    input.files = selection.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect(p.getByText('fictional.png')).toBeVisible({ timeout: 3000 });
  await save(p);
  await p.reload({ waitUntil: 'networkidle' });
  await saved(p);
  await button(p, /Edit draft/i).click();
  await expect(p.getByText('fictional.png')).toBeVisible({ timeout: 2000 });
});
for (const failDecode of [false, true]) {
  test(
    'EXIF privacy with ' + (failDecode ? 'unavailable' : 'working') + ' image decoder',
    async ({ page }) => {
      await page.goto('/', { waitUntil: 'networkidle' });
      await page.locator('input[type=file]').evaluate(async (input: HTMLInputElement, fail) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 16;
        const source = Uint8Array.from(atob(canvas.toDataURL('image/jpeg').split(',')[1]), (c) =>
          c.charCodeAt(0),
        );
        // Synthetic EXIF ImageDescription containing only the word FICTIONAL.
        const exif = [
          69,
          120,
          105,
          102,
          0,
          0,
          73,
          73,
          42,
          0,
          8,
          0,
          0,
          0,
          1,
          0,
          14,
          1,
          2,
          0,
          10,
          0,
          0,
          0,
          26,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          ...new TextEncoder().encode('FICTIONAL'),
          0,
        ];
        const original = new Uint8Array([
          255,
          216,
          255,
          225,
          0,
          exif.length + 2,
          ...exif,
          ...source.slice(2),
        ]);
        const bitmap = await createImageBitmap(new Blob([original], { type: 'image/jpeg' }));
        bitmap.close();
        if (fail)
          window.createImageBitmap = async () => {
            throw new Error('Simulated decoder unavailable');
          };
        const selection = new DataTransfer();
        selection.items.add(new File([original], 'fictional.jpg', { type: 'image/jpeg' }));
        input.files = selection.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }, failDecode);
      const preview = page.locator('.photo-thumb');
      if (failDecode) {
        await expect(
          page.getByRole('alert').filter({ hasText: /original photo was not added/ }),
        ).toBeVisible();
        await expect(preview).toHaveCount(0);
        await expect(page.getByLabel(/What did you notice/i)).toBeEditable();
        return;
      }
      await expect(preview).toBeVisible();
      await save(page);
      const bytes = await page.evaluate(async () => {
        const db = await new Promise<IDBDatabase>((resolve) => {
          const req = indexedDB.open('resolba-device-db');
          req.onsuccess = () => resolve(req.result);
        });
        const stored = await new Promise<{ blob: Blob }[]>((resolve) => {
          const req = db.transaction('evidence_blobs').objectStore('evidence_blobs').getAll();
          req.onsuccess = () => resolve(req.result);
        });
        db.close();
        return Array.from(new Uint8Array(await stored[0].blob.arrayBuffer()));
      });
      const output = new TextDecoder().decode(new Uint8Array(bytes));
      expect(output.includes('FICTIONAL')).toBe(false);
    },
  );
}

test('C26: storage denial leaves a visible warning after a clear request', async ({ page }) => {
  await form(page);
  await save(page);
  await saved(page);
  await page.locator('details.harness-drawer summary').click();
  await page.getByLabel(/Simulate browser storage denied/i).check();
  await button(page, /Clear all local data/i).click();
  await button(page, /Yes, clear all local data/i).click();
  await expect(page.getByText(/Could not delete saved data/)).toBeVisible();
  await page.getByLabel(/Simulate browser storage denied/i).uncheck();
  await expect(page.getByText('North abutment of Example Footbridge')).toBeVisible();
});
