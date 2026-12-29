// Captures every public route at 1440 and 390 for the creative review.
// Pass 1 (reduced motion): every reveal in its final state, comparable with the "before" set.
// Pass 2 (normal motion): preloader skipped, page scrolled through so reveals run, then captured.
// Usage: node scripts/creative-review/capture.mjs <baseUrl> [outDir] [inventory.json]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || '/opt/npm-tools/node_modules/playwright');
const base = (process.argv[2] || 'http://localhost:3000').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || '/home/claude/cr-assets/after');
const invPath = process.argv[4] || '/home/claude/cr-assets/before/inventory.json';
fs.mkdirSync(out, { recursive: true });
export const nameOf = (route) => (route === '/' ? 'home' : route.slice(1).replace(/\//g, '_'));
const routes = [...new Set(JSON.parse(fs.readFileSync(invPath, 'utf8')).map((r) => r.route))];
const WIDTHS = [1440, 390];
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const results = [];

async function settle(page) {
  await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(600);
}
async function scrollThrough(page) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 500) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(120); }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
}
for (const route of routes) {
  for (const w of WIDTHS) {
    for (const pass of ['final', 'motion']) {
      const ctx = await browser.newContext({ viewport: { width: w, height: w === 1440 ? 900 : 844 }, reducedMotion: pass === 'final' ? 'reduce' : 'no-preference', isMobile: w < 768, hasTouch: w < 768 });
      const page = await ctx.newPage();
      let status = 0; let finalUrl = route; let overflowX = null; let note = '';
      try {
        const resp = await page.goto(base + route, { waitUntil: 'domcontentloaded', timeout: 60000 });
        status = resp ? resp.status() : 0;
        await settle(page);
        if (pass === 'motion') {
          await page.locator('[data-skip]').first().click({ timeout: 1500 }).catch(() => {});
          await page.waitForTimeout(800);
          await scrollThrough(page);
        }
        finalUrl = new URL(page.url()).pathname + new URL(page.url()).search;
        overflowX = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        const file = `${nameOf(route)}-${w}${pass === 'motion' ? '-motion' : ''}.png`;
        await page.screenshot({ path: path.join(out, file), fullPage: true });
      } catch (e) { note = String(e.message || e).slice(0, 160); }
      results.push({ route, width: w, pass, status, finalUrl, overflowX, note });
      console.log(route, w, pass, status, overflowX, note);
      await ctx.close();
    }
  }
}
await browser.close();
fs.writeFileSync(path.join(out, 'inventory-after.json'), JSON.stringify(results, null, 2));
