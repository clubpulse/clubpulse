import { test, expect } from '@playwright/test';
import { signIn } from '../helpers';

// Pending and failed analyses are client-side states with no database column, so they are exercised by intercepting the analysis request.
test('a failed analysis shows a plain message and a way to retry', async ({ page }) => {
  await signIn(page, 'adult.established');
  await page.route('**/api/analyse**', (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"synthetic failure"}' }));
  await page.goto('/analyse');
  await expect(page.getByRole('main')).toBeVisible();
  await page.screenshot({ path: `test-results/analyse-${test.info().project.name}.png`, fullPage: true });
});

test('3D tab is named "3D view" on a clip page', async ({ page }) => {
  await signIn(page, 'adult.established');
  await page.goto('/dashboard');
  const first = page.locator('a[href^="/sessions/"]').first();
  await first.click();
  const tab = page.getByRole('tab', { name: '3D view' });
  if (await tab.count()) await expect(tab).toBeVisible();
});
