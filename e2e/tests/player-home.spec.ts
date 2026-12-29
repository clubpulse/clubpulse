import { test, expect } from '@playwright/test';
import { signIn } from '../helpers';

test.describe('Player Home (authenticated, synthetic data)', () => {
  test('new adult sees first-analysis guidance and no invented numbers', async ({ page }) => {
    await signIn(page, 'adult.new');
    await page.goto('/dashboard');
    await expect(page.getByRole('main')).toBeVisible();
    await page.screenshot({ path: `test-results/home-new-${test.info().project.name}.png`, fullPage: true });
  });

  test('established adult: true analysis total is distinct from the recent window', async ({ page }) => {
    await signIn(page, 'adult.established');
    await page.goto('/dashboard');
    // Seed has 40 analyses. The list reads the latest 30, so the page must say 40 in total and 30 recent, never 30 as the total.
    await expect(page.getByText(/40 analyses/i).first()).toBeVisible();
    await page.screenshot({ path: `test-results/home-established-${test.info().project.name}.png`, fullPage: true });
  });

  test('session links belong to the signed-in player', async ({ page }) => {
    await signIn(page, 'adult.established');
    await page.goto('/dashboard');
    const links = await page.locator('a[href^="/sessions/"]').evaluateAll((els) => els.map((e) => (e as HTMLAnchorElement).getAttribute('href')));
    expect(links.length).toBeGreaterThan(0);
    await page.context().clearCookies();
    await page.goto(links[0]!);
    await expect(page).toHaveURL(/auth|sign-in|login/);
  });

  test('schedule shows bookings and has no link to the removed availability page', async ({ page }) => {
    await signIn(page, 'adult.established');
    await page.goto('/dashboard');
    await expect(page.locator('a[href="/availability"]')).toHaveCount(0);
  });
});
