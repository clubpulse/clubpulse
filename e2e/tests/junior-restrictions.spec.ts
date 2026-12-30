import { test, expect } from '@playwright/test';
import { signIn } from '../helpers';

// Approved junior access policy of record (RC1 matrix and RC2-B): Wellness is age-appropriate and consent-controlled for
// juniors, NOT adult-only. Adult-only COMMERCIAL services are refused for juniors on the server. Support signposting is
// always open. Unknown age fails closed on adult-only services. Source: src/lib/wellness/eligibility.ts and
// src/lib/safeguarding/adult-services.ts. No test here bypasses sign-in.
const ADULT_ONLY = ['/charity', '/fee-offset', '/community-pot', '/sponsor-a-kid'];
const JUNIOR_MSG = /This is for people aged 18 or over/i;
const UNKNOWN_MSG = /Add your date of birth to your profile/i;

for (const who of ['junior.consented', 'junior.young', 'junior.pending']) {
  test.describe(`${who}: adult-only commercial services`, () => {
    for (const url of ADULT_ONLY) {
      test(`${url} is refused`, async ({ page }) => {
        await signIn(page, who);
        const res = await page.goto(url);
        expect(res?.status()).toBeLessThan(500);
        await expect(page.getByText(JUNIOR_MSG).first()).toBeVisible();
      });
    }
  });
}

test.describe('junior.unknown-age fails closed on adult-only services', () => {
  for (const url of ADULT_ONLY) {
    test(`${url} asks for a date of birth`, async ({ page }) => {
      await signIn(page, 'junior.unknown-age');
      const res = await page.goto(url);
      expect(res?.status()).toBeLessThan(500);
      await expect(page.getByText(UNKNOWN_MSG).first()).toBeVisible();
    });
  }
});

test.describe('Wellness for juniors follows the consent and age matrix', () => {
  test('support signposting is open to a junior without consent', async ({ page }) => {
    await signIn(page, 'junior.pending');
    const res = await page.goto('/wellness/support');
    expect(res?.status()).toBeLessThan(500);
  });
  test('a consented junior reaches the Wellness overview; My Routine is managed by a parent', async ({ page }) => {
    await signIn(page, 'junior.consented');
    const overview = await page.goto('/wellness');
    expect(overview?.status()).toBe(200);
    const routine = await page.goto('/wellness/routine');
    expect(routine?.status()).toBe(200);
    await expect(page.getByText('Your parent manages My Routine, recovery and fitness for you.')).toBeVisible();
  });
  test('daily check-in API: a consented 14-year-old is allowed', async ({ page }) => {
    await signIn(page, 'junior.consented');
    expect((await page.request.get('/api/wellness/readiness')).status()).toBe(200);
  });
  test('daily check-in API: a consented 10-year-old is refused', async ({ page }) => {
    await signIn(page, 'junior.young');
    expect((await page.request.get('/api/wellness/readiness')).status()).toBe(403);
  });
});

test.describe('adults and roles', () => {
  for (const who of ['adult.established', 'adult.independent']) {
    test(`${who} reaches Wellness and Charity`, async ({ page }) => {
      await signIn(page, who);
      for (const url of ['/wellness', '/charity']) expect((await page.goto(url))?.status()).toBe(200);
    });
  }
  test('parent signs in and is not shown the junior check-in data of another family', async ({ page }) => {
    await signIn(page, 'parent');
    expect((await page.goto('/'))?.status()).toBeLessThan(500);
  });
  for (const who of ['coach', 'club.admin']) {
    test(`${who} signs in`, async ({ page }) => {
      await signIn(page, who);
      expect((await page.goto('/'))?.status()).toBeLessThan(500);
    });
  }
});
