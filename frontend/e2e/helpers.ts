import { type Page, expect } from '@playwright/test';
export const button = (p: Page, name: RegExp) => p.getByRole('button', { name });
export const saved = async (p: Page) =>
  p.getByRole('link', { name: /Saved on this device/i }).click();
export async function form(p: Page) {
  await p.goto('/', { waitUntil: 'networkidle' });
  await p.getByLabel(/Where did you see it/i).fill('North abutment of Example Footbridge');
  await p.getByLabel(/Construction defect/i).check();
  await p.getByLabel(/What did you notice/i).fill('Missing bolt on the north railing post.');
}
export async function save(p: Page) {
  await button(p, /^Save draft$/i).click();
  await p.getByLabel(/Save this draft on this device/i).check();
  await button(p, /Confirm save draft/i).click();
  await expect(p.locator('.count-pill')).toHaveText('1');
}
export async function queue(p: Page) {
  await button(p, /Review report/i).click();
  await button(p, /Save and send when online/i).click();
  await p.getByLabel(/Authorize this device to queue/i).check();
  await p.getByLabel(/Store the private recovery credential/i).check();
  await button(p, /Confirm and queue report/i).click();
  await expect(button(p, /Send now/i)).toBeVisible();
}
