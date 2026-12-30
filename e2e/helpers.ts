import fs from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';

type Accounts = Record<string, { email: string; password: string }>;

/** Synthetic accounts written by scripts/test-env/seed.mjs. Never committed. */
export function account(name: string) {
  const file = path.join(__dirname, '..', 'test-env', '.accounts.json');
  if (!fs.existsSync(file)) throw new Error('Run `node scripts/test-env/seed.mjs` first: test-env/.accounts.json is missing.');
  const all = JSON.parse(fs.readFileSync(file, 'utf8')) as Accounts;
  if (!all[name]) throw new Error(`No synthetic account named ${name}`);
  return all[name];
}

/** Signs in through the real sign-in form. No cookie injection, no auth bypass. */
export async function signIn(page: Page, name: string) {
  const { email, password } = account(name);
  await page.goto('/auth/sign-in');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/auth/sign-in'), { timeout: 20_000 });
}
