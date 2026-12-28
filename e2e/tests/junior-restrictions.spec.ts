import { test, expect } from '@playwright/test';
import { signIn } from '../helpers';

// Needs the safeguarding change (separate PR) to be present in the build under test.
const RESTRICTED = ['/wellness', '/wellness/routine', '/wellness/support', '/companion'];

for (const who of ['junior.consented', 'junior.unknown-age']) {
  test.describe(`${who}`, () => {
    for (const url of RESTRICTED) {
      test(`${url} shows the restricted screen`, async ({ page }) => {
        await signIn(page, who);
        const res = await page.goto(url);
        expect(res?.status()).toBeLessThan(500);
        await expect(page.getByText(/not available/i).first()).toBeVisible();
      });
    }
    test('direct API calls are refused', async ({ page }) => {
      await signIn(page, who);
      const res = await page.request.get('/api/wellness/readiness');
      expect(res.status()).toBe(403);
    });
  });
}

test('adult reaches Wellness', async ({ page }) => {
  await signIn(page, 'adult.established');
  const res = await page.goto('/wellness');
  expect(res?.status()).toBe(200);
});
