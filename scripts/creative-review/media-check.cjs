// Verifies the homepage film band behaviour and captures homepage screenshots. Usage: node scripts/creative-review/media-check.cjs <baseUrl> [outDir]
const { chromium } = require(process.env.PLAYWRIGHT_PATH || '/opt/npm-tools/node_modules/playwright');
const fs = require('node:fs');
const base = (process.argv[2] || 'http://localhost:3302').replace(/\/$/, '');
const out = process.argv[3] || '/tmp/cr-media'; fs.mkdirSync(out, { recursive: true });
const results = []; const rec = (name, ok, info = '') => { results.push({ name, ok, info }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (info ? ' :: ' + info : '')); };
const vstate = (page) => page.evaluate(() => { const v = document.querySelector('.pub-film-video'); const f = document.querySelector('.pub-film'); return { hasVideo: !!v, paused: v ? v.paused : null, ended: v ? v.ended : null, muted: v ? v.muted : null, t: v ? v.currentTime : null, src: v ? v.currentSrc.split('/').pop() : null, state: f && f.dataset.state, motion: f && f.dataset.motion, btn: (document.querySelector('.pub-film-btn') || {}).textContent || null, audioTracks: v && v.audioTracks ? v.audioTracks.length : null }; });
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  for (const [label, vp] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: label === 'mobile' ? 2 : 1, isMobile: label === 'mobile', hasTouch: label === 'mobile' });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    const reqs = []; page.on('request', (r) => { if (/ground-aerial/.test(r.url())) reqs.push(r.url().split('/').pop()); });
    await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-skip]', { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(800);
    rec(`${label}: nothing from the film requested before it is near the viewport`, reqs.filter((r) => /mp4/.test(r)).length === 0, reqs.join(','));
    await page.click('[data-skip]').catch(() => {}); await page.waitForTimeout(1800);
    await page.screenshot({ path: `${out}/${label}-home-hero.png` });
    // scroll to the film band
    await page.evaluate(() => document.querySelector('#ground').scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(3500);
    let st = await vstate(page);
    rec(`${label}: video attached and playing, muted, no audio`, st.hasVideo && st.paused === false && st.muted === true && !st.audioTracks, JSON.stringify(st));
    rec(`${label}: correct source for the viewport`, label === 'mobile' ? /720/.test(st.src) : /1080/.test(st.src), st.src);
    await page.screenshot({ path: `${out}/${label}-home-film.png` });
    // pause control
    await page.click('.pub-film-btn'); await page.waitForTimeout(400); st = await vstate(page);
    rec(`${label}: Pause control pauses and stays paused`, st.paused === true && /Play/.test(st.btn || ''), JSON.stringify(st));
    await page.click('.pub-film-btn'); await page.waitForTimeout(600); st = await vstate(page);
    rec(`${label}: Play control resumes`, st.paused === false && /Pause/.test(st.btn || ''), JSON.stringify(st));
    // out of view pauses
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(800); st = await vstate(page);
    rec(`${label}: pauses when scrolled out of view`, st.paused === true, JSON.stringify(st));
    await page.evaluate(() => document.querySelector('#ground').scrollIntoView({ block: 'center' })); await page.waitForTimeout(900); st = await vstate(page);
    rec(`${label}: resumes when back in view`, st.paused === false, JSON.stringify(st));
    // plays to the end and rests
    await page.waitForTimeout(11000); st = await vstate(page);
    rec(`${label}: plays once and rests on the last frame with a Replay control`, st.ended === true && /Replay/.test(st.btn || ''), JSON.stringify(st));
    await page.screenshot({ path: `${out}/${label}-home-film-end.png` });
    // layout stability: film band height constant
    const cls = await page.evaluate(() => new Promise((res) => { let s = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) s += e.value; }).observe({ type: 'layout-shift', buffered: true }); setTimeout(() => res(s), 500); }));
    rec(`${label}: cumulative layout shift small after load`, cls < 0.1, String(cls.toFixed(4)));
    rec(`${label}: no page errors`, errors.length === 0, errors.join(' | '));
    rec(`${label}: no horizontal overflow`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    await ctx.close();
  }
  // reduced motion: poster only, no video, no button
  const rctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const rp = await rctx.newPage(); const rreq = []; rp.on('request', (r) => { if (/ground-aerial.*mp4/.test(r.url())) rreq.push(r.url()); });
  await rp.goto(base + '/', { waitUntil: 'networkidle' }); await rp.evaluate(() => document.querySelector('#ground').scrollIntoView({ block: 'center' })); await rp.waitForTimeout(2500);
  const rs = await vstate(rp);
  rec('reduced motion: poster only, no video element, no control, no video download', !rs.hasVideo && !rs.btn && rreq.length === 0 && rs.motion === 'off', JSON.stringify(rs));
  rec('reduced motion: poster image loaded', await rp.evaluate(() => { const i = document.querySelector('.pub-film-poster'); return !!i && i.complete && i.naturalWidth > 0; }));
  await rp.screenshot({ path: `${out}/reduced-home-film.png` });
  // save-data
  const sctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const sp = await sctx.newPage();
  await sp.addInitScript(() => { Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true }); });
  await sp.goto(base + '/', { waitUntil: 'networkidle' }); await sp.evaluate(() => document.querySelector('#ground').scrollIntoView({ block: 'center' })); await sp.waitForTimeout(2000);
  const ss = await vstate(sp); rec('data saver: poster only, no video', !ss.hasVideo, JSON.stringify(ss));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length; console.log(`\n${results.length - fails} of ${results.length} passed`); fs.writeFileSync(`${out}/media-check-results.json`, JSON.stringify(results, null, 2)); process.exit(fails ? 1 : 0);
})();
