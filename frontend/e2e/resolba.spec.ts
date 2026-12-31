import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function assertNoAxeViolations(page: Page, screenName: string) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const summary = results.violations.map(
    (v) => `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node(s))`,
  );
  expect(summary, `WCAG 2.2 AA violations on ${screenName}`).toEqual([]);
}

test.describe('Resolba 360px mobile E2E, WCAG 2.2 AA, offline IndexedDB & SW cache audit', () => {
  test('N01/N02/N09/N10/C20: initial route stays lean, passes WCAG 2.2 AA across all screens, and fits 360px without overflow', async ({
    page,
  }) => {
    const requestedUrls: string[] = [];
    page.on('request', (req) => requestedUrls.push(req.url()));

    await page.goto('/', { waitUntil: 'networkidle' });

    // N09 real-browser check: zero map libraries and zero lazy staff chunks on initial load
    expect(requestedUrls.some((u) => /leaflet|maplibre|mapbox/i.test(u))).toBe(false);
    expect(requestedUrls.some((u) => /StaffWorkspace|staff-simulator/i.test(u))).toBe(false);

    // N02 360px mobile viewport check: no horizontal overflow
    const overflow360 = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow360).toBe(false);

    // WCAG 2.2 AA scan on /report
    await assertNoAxeViolations(page, '/report');

    // Blank submission displays linked error summary and moves focus to first invalid field
    await page.getByRole('button', { name: /Review report/i }).click();
    await expect(page.getByText(/Please fix the following before continuing/i)).toBeVisible();
    await expect(page.locator('#field-site')).toBeFocused();

    // Enter text, switch EN -> FIL -> EN, confirm unsent values remain intact
    await page.getByLabel(/Where did you see it/i).fill('East entrance of Example Footbridge');
    await page.getByLabel(/Construction defect/i).check();
    await page.getByLabel(/What did you notice/i).fill('Loose railing at the east entrance.');
    await page.getByRole('button', { name: 'FIL', exact: true }).click();
    await expect(page.getByLabel(/Saan mo ito nakita/i)).toHaveValue(
      'East entrance of Example Footbridge',
    );
    await page.getByRole('button', { name: 'EN', exact: true }).click();

    // Review screen WCAG 2.2 AA scan
    await page.getByRole('button', { name: /Review report/i }).click();
    await expect(page.getByRole('heading', { name: /Review your report/i })).toBeVisible();
    await assertNoAxeViolations(page, '/report/review');

    // Saved, Track, Public cases, Data, and lazy-loaded Staff screens WCAG 2.2 AA scans
    await page.getByRole('link', { name: /Saved on this device/i }).click();
    await assertNoAxeViolations(page, '/saved');

    await page.getByRole('link', { name: /Track a report/i }).click();
    await assertNoAxeViolations(page, '/track');

    await page.getByRole('link', { name: /Public cases/i }).click();
    await expect(page.getByText(/Agency reports fixed/i)).toBeVisible();
    await assertNoAxeViolations(page, '/cases');

    await page.getByRole('button', { name: /Download data/i }).click();
    await expect(page.getByRole('heading', { name: /Download public case data/i })).toBeVisible();
    await assertNoAxeViolations(page, '/data');

    await page.getByRole('link', { name: /Staff sign-in/i }).click();
    await expect(page.getByText(/Sign in with a fictional test role/i)).toBeVisible();
    await assertNoAxeViolations(page, '/staff');
  });

  test('C03/C04/C28/C41: January demonstration in real Chromium with lost reply, intake pause recovery, and secret hygiene', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    // Open simulator drawer and arm "Drop next submit reply AFTER server commit"
    await page.locator('details.harness-drawer summary').click();
    await page.getByLabel(/Drop next submit reply AFTER server commit/i).check();

    // Submit fictional report
    await page.getByLabel(/Where did you see it/i).fill('East footbridge entrance');
    await page.getByLabel(/Construction defect/i).check();
    await page
      .getByLabel(/What did you notice/i)
      .fill('Loose metal railing on the east entrance ramp.');
    await page.getByRole('button', { name: /Review report/i }).click();
    await expect(page.getByText(/Keep this tab open until you get a receipt/i)).toBeVisible();
    await page.getByRole('button', { name: /^Send report$/i }).click();

    await expect(page.locator('main').getByText(/We could not confirm receipt/i)).toBeVisible();
    await expect(page.locator('details.harness-drawer summary')).toContainText('Reports: 1');
    await expect(page.locator('details.harness-drawer summary')).toContainText(
      'Outbound agency messages: 0',
    );

    // Pause new intake before recovering — valid recovery MUST still succeed (C41)
    await page.getByLabel(/Pause new intake/i).check();
    await page.getByRole('button', { name: /Check for receipt/i }).click();

    const receiptBox = page.getByTestId('receipt-id');
    await expect(receiptBox).toBeVisible();
    const receiptId = (await receiptBox.textContent())!.trim();
    expect(receiptId).toMatch(/^[A-Za-z0-9_-]{22}$/);
    await expect(page.locator('details.harness-drawer summary')).toContainText('Reports: 1');

    // Secret starts masked and never leaks into URL, title, or localStorage
    await expect(page.getByTestId('recovery-code')).toContainText('••••');
    await page.getByRole('button', { name: /Reveal recovery code/i }).click();
    const token = (await page.getByTestId('recovery-code').textContent())!.trim();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);

    const pageTitle = await page.title();
    expect(pageTitle).not.toContain(receiptId);
    expect(pageTitle).not.toContain(token);
    expect(page.url()).not.toContain(receiptId);
    expect(page.url()).not.toContain(token);

    // Wrong recovery code returns generic error on Track screen (C04)
    await page.getByRole('link', { name: /Track a report/i }).click();
    await page.getByLabel(/Receipt reference/i).fill(receiptId);
    await page.getByLabel(/Private recovery code/i).fill('wrong-token-value');
    await page.getByRole('button', { name: /Check private status/i }).click();
    await expect(
      page.getByText(/We could not open this report\. Check the reference and recovery code\./i),
    ).toBeVisible();
  });

  test('C25/C26: real Chromium IndexedDB draft & queued outbox survive full page reload and offline mode', async ({
    page,
    context,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    // Save draft with explicit consent
    await page.getByLabel(/Where did you see it/i).fill('North abutment of Example Footbridge');
    await page.getByLabel(/Construction defect/i).check();
    await page.getByLabel(/What did you notice/i).fill('Missing bolt on the north railing post.');
    await page.getByRole('button', { name: /^Save draft$/i }).click();
    await page.getByLabel(/Save this draft on this device/i).check();
    await page.getByRole('button', { name: /Confirm save draft/i }).click();

    // Full browser reload — draft MUST persist in real IndexedDB (C25)
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByRole('link', { name: /Saved on this device/i }).click();
    await expect(page.getByText('North abutment of Example Footbridge')).toBeVisible();

    // Edit draft -> promote to offline queue with separate queue & credential consents
    await page.getByRole('button', { name: /Edit draft/i }).click();
    await page.getByRole('button', { name: /Review report/i }).click();
    await page.getByRole('button', { name: /Save and send when online/i }).click();
    await page.getByLabel(/Authorize this device to queue/i).check();
    await page.getByLabel(/Store the private recovery credential/i).check();
    await page.getByRole('button', { name: /Confirm and queue report/i }).click();

    await expect(
      page.locator('#main-content .badge', { hasText: 'Waiting to send' }),
    ).toBeVisible();

    // Go offline and verify Send now is disabled cleanly
    await context.setOffline(true);
    await expect(page.getByText(/Offline mode:/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Send now/i })).toBeDisabled();

    // Go back online and send queued item -> confirmed receipt
    await context.setOffline(false);
    await expect(page.getByRole('button', { name: /Send now/i })).toBeEnabled();
    await page.getByRole('button', { name: /Send now/i }).click();
    await expect(page.getByTestId('receipt-id')).toBeVisible();

    // Clear all local device data from Saved view
    await page.getByRole('link', { name: /Saved on this device/i }).click();
    await page.getByRole('button', { name: /Clear all local data/i }).click();
    await page.getByRole('button', { name: /Yes, clear all local data/i }).click();
    await expect(page.getByText(/No queued or pending submissions saved/i)).toBeVisible();
  });

  test('C27: Service Worker caches only static shell assets, excludes private/public data routes, and serves shell offline', async ({
    page,
    context,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    // Wait for /sw.js registration & activation
    const swState = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return 'unsupported';
      const reg = await navigator.serviceWorker.ready;
      return reg.active?.state ?? 'none';
    });
    expect(swState).toBe('activated');

    // Reload once so the activated SW controls the page and caches static Vite assets
    await page.reload({ waitUntil: 'networkidle' });

    // Visit Public cases & Data to make sure dynamic views never enter Cache Storage
    await page.getByRole('link', { name: /Public cases/i }).click();
    await expect(page.getByText(/Agency reports fixed/i)).toBeVisible();

    const cachedPaths = await page.evaluate(async () => {
      const names = await caches.keys();
      const paths: string[] = [];
      for (const name of names) {
        const cache = await caches.open(name);
        const reqs = await cache.keys();
        for (const req of reqs) {
          paths.push(new URL(req.url).pathname);
        }
      }
      return paths;
    });

    expect(cachedPaths).toContain('/index.html');
    const forbidden = ['/api/', '/cases', '/data', '/track', '/receipt', '/staff', '/media'];
    for (const p of cachedPaths) {
      expect(forbidden.some((prefix) => p.startsWith(prefix))).toBe(false);
    }

    // Offline reload MUST serve the cached app shell cleanly
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /What did you see/i })).toBeVisible();
    await context.setOffline(false);
  });

  test('C09/C23: Staff workspace enforces role isolation, 409 stale-version conflict, session revocation, and zero localStorage tokens', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.getByRole('link', { name: /Staff sign-in/i }).click();
    await page.getByRole('button', { name: /Officer A \(North DEO/i }).click();

    await expect(
      page.getByText(/Assigned cases for Example North District Office/i),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: /^Reports$/i })).toHaveCount(0);

    // Zero staff credentials in localStorage
    const lsCount = await page.evaluate(() => localStorage.length);
    expect(lsCount).toBe(0);

    // Open assigned referral, trigger concurrent edit -> 409 stale version banner
    await page.getByRole('button', { name: /Open approved referral/i }).first().click();
    await page.getByRole('button', { name: /Simulate concurrent edit/i }).click();
    await page.getByLabel(/Reason for state change/i).fill('Acknowledging referral');
    await page.getByRole('button', { name: /Acknowledge case/i }).click();
    await expect(
      page.getByText(/Someone changed this case\. Review the latest version before saving\./i),
    ).toBeVisible();

    // Simulate revoked session -> clears private views and returns to sign-in
    await page.getByRole('button', { name: /Simulate revoked session/i }).click();
    await expect(
      page.getByText(/Your staff session has expired or been revoked/i),
    ).toBeVisible();
    await expect(page.getByText(/Sign in with a fictional test role/i)).toBeVisible();
  });
});
