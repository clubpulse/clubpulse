// Captures synthetic-fixture product screens into public/site/product (webp) with a manifest.
// Usage: node scripts/creative-review/capture-product.mjs [baseUrl] [onlyScreen]
// Requires Playwright (global at /opt/npm-tools) and sharp (repo). Dev server must allow /dev-preview.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || '/opt/npm-tools/node_modules/playwright');
const sharp = require('sharp');
const base = process.argv[2] || 'http://localhost:3202';
const only = process.argv[3];
const out = path.resolve('public/site/product');
fs.mkdirSync(out, { recursive: true });

// [screen, audience, phone?, state description, truthful description]
const LIST = [
  // player-home and player-today are not captured: the one-fix card shows a clipped LAST SESSION label (see KNOWN_ISSUES.md).
  ['player-progress', 'adult-player', true, 'Progress tab populated', 'Progress view with invented clip history.'],
  ['player-schedule', 'adult-player', true, 'Schedule tab populated', 'Player schedule with invented sessions.'],
  ['video-analysis', 'adult-player', true, 'Upload state, no clip chosen', 'Video Analysis workspace before a clip is chosen.'],
  ['video-analysis-pose', 'adult-player', true, 'Analysed state, biomechanics figure', 'Pose figure with measured angles from a synthetic pose; readings are invented.'],
  ['ball-tracking', 'adult-player', true, 'Upload state, no clip chosen', 'Ball tracking workspace before a clip is chosen.'],
  ['pitch-map', 'adult-player', true, 'Pitch map with trajectory', 'Pitch map and ball trajectory drawn from invented deliveries.'],
  ['net-lab', 'adult-player', true, 'Workspace, no session', 'Net Lab workspace before a session is started.'],
  ['net-lab-diagrams', 'adult-player', true, 'Pitch map and wagon wheel', 'Net Lab pitch map and wagon wheel from invented balls.'],
  ['replay-3d', 'adult-player', true, '3D movement replay', 'Movement replay from a synthetic pose sequence; not a recording of a real player.'],
  ['performance', 'adult-player', true, 'Performance and progress', 'Performance and progress comparison with invented values.'],
  ['academy-home', 'adult-player', true, 'Academy home, in progress', 'Academy levels, Cricket IQ and continue card with invented progress.'],
  ['academy-lesson', 'adult-player', true, 'Lesson theory', 'An Academy lesson as presented to a learner.'],
  ['academy-states', 'adult-player', true, 'Completion, locked and coming soon', 'Academy completion, locked and coming-soon states.'],
  ['wellness-overview', 'adult-player', true, 'Wellness overview, checked in', 'Wellness check-in, trend and support card with invented entries.'],
  ['community-feed', 'adult-player', true, 'Adult community feed', 'Community feed for an adult member with invented posts.'],
  // coach-roster, coach-reviews, coach-sessions and coach-progress are not captured: they fetch data and show error or loading states without a backend (see KNOWN_ISSUES.md).
  ['coach-home', 'coach', true, 'Coach Home populated', 'Coach Home with invented sessions and reviews.'],
  ['parent-home', 'parent', true, 'Parent Home populated', 'Parent Home with invented linked juniors.'],
  ['my-juniors', 'parent', true, 'My Juniors populated', 'My Juniors list with invented children.'],
  ['junior-record', 'parent', true, 'Junior record and consent choices', 'Consent choices for a junior, parent view.'],
  ['consent-list', 'parent', true, 'Consent list', 'Consent and safeguarding presentation with invented entries.'],
  ['club-home', 'admin', true, 'Club Admin Home populated', 'Club admin home with invented items.'],
  ['club-dashboard', 'admin', true, 'Club dashboard (admin)', 'Club management dashboard with invented figures.'],
  ['club-coaches', 'admin', true, 'Coach approvals', 'Club coach approvals with invented coaches.'],
  ['club-finance', 'admin', true, 'Finance populated', 'Club finance view with invented amounts.'],
  ['club-members', 'admin', true, 'Join and member approvals', 'Member approvals with invented people.'],
  ['club-fixtures', 'admin', true, 'Fixtures and availability', 'Fixtures and availability with invented fixtures.'],
  ['club-squad', 'admin', true, 'Squad selection', 'Squad selection (XI) with invented players.'],
];

const HIDE = `[data-preview-banner],nextjs-portal,[data-nextjs-toast],[data-nextjs-dev-tools-button]{display:none!important}
p{--x:0}
`;
const manifest = [];
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function shoot(screen, who, kind, desc, truth) {
  const phone = kind === 'phone';
  const ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: phone ? 3 : 2, reducedMotion: 'reduce', isMobile: phone, hasTouch: phone });
  const page = await ctx.newPage();
  await page.goto(`${base}/dev-preview/${screen}?who=${who}`, { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
  await page.addStyleTag({ content: HIDE });
  // Remove the fixture caption paragraph(s) only in the capture.
  await page.evaluate(() => { document.querySelectorAll('p').forEach((p) => { if (/^Synthetic fixture:/.test(p.textContent || '')) p.style.display = 'none'; }); });
  await page.evaluate(() => { document.querySelectorAll('div,section').forEach((d) => { if (/^Dev only/.test((d.textContent || '').trim()) && (d.textContent || '').length < 160) d.style.display = 'none'; }); });
  if (screen === 'video-analysis') { await page.keyboard.press('Escape'); await page.locator('button[aria-label*="lose" i]').first().click({ timeout: 1500 }).catch(() => {}); }
  await page.waitForTimeout(screen.startsWith('replay') || screen === 'pitch-map' ? 3500 : 1200);
  const file = `${screen}-${who}-${kind}`;
  const png = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: phone ? 390 : 1440, height: phone ? 844 : 900 } });
  await ctx.close();
  const img = sharp(png);
  let q = 82; let w = phone ? 780 : 1920;
  let buf = await img.clone().resize({ width: w }).webp({ quality: q }).toBuffer();
  while (buf.length > 250 * 1024 && q > 55) { q -= 6; buf = await img.clone().resize({ width: w }).webp({ quality: q }).toBuffer(); }
  fs.writeFileSync(path.join(out, file + '.webp'), buf);
  const meta = await sharp(buf).metadata();
  manifest.push({ file: file + '.webp', screen, audience: who, form: kind, width: meta.width, height: meta.height, bytes: buf.length, quality: q, state: desc, shows: truth, caution: ['community-feed','academy-lesson','academy-states'].includes(screen) ? 'Fixture contains placeholder wording; crop or do not show text at reading size.' : undefined, data: 'Synthetic fixtures. Existing components, invented values. Not a real player, club or clip.' });
  console.log(file, buf.length);
}
for (const [screen, who, ph, desc, truth] of LIST) {
  if (only && screen !== only) continue;
  await shoot(screen, who, 'desktop', desc, truth);
  if (ph) await shoot(screen, who, 'phone', desc, truth);
}
await browser.close();
const mp = path.join(out, 'manifest.json');
let prev = []; if (only && fs.existsSync(mp)) prev = JSON.parse(fs.readFileSync(mp, 'utf8')).files.filter((f) => f.screen !== only);
const files = [...prev, ...manifest];
fs.writeFileSync(mp, JSON.stringify({ generated: 'creative redesign product captures', label: 'Illustrative. Synthetic data.', files }, null, 2));
console.log('total bytes', files.reduce((a, f) => a + f.bytes, 0));
