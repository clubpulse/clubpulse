/* eslint-disable @typescript-eslint/no-require-imports */
// Real intersection audit: heading text line boxes vs media, buttons, lede and other hero content, per viewport.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const base = process.argv[2] || 'http://localhost:3320';
const pages = (process.argv[3] || '/,/roles/players,/roles/coaches,/roles/parents,/players/analysis,/players/community,/players/wellness,/players/academy,/for-clubs,/pricing,/scores,/about,/faq,/safeguarding,/get-started,/contact,/our-story').split(',');
const widths = [320, 390, 430, 768, 1024, 1280, 1440, 1920];
const shotDir = process.argv[4] || '';
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const out = [];
  for (const p of pages) for (const w of widths) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(base + p, { waitUntil: 'load', timeout: 120000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => {
      const h1 = document.querySelector('main h1, h1'); if (!h1) return { err: 'no h1' };
      const band = h1.closest('section, .pub-band, [class*="hero"]') || h1.parentElement;
      // hero scope = the first band containing the h1
      const hero = h1.closest('.pub-band') || band;
      const vis = (el) => { let n = el; if (el.tagName === 'IMG') { let a = el.parentElement; while (a && a !== document.body) { const o = getComputedStyle(a).overflow; if (o === 'hidden' || o === 'clip') { n = a; break; } a = a.parentElement; } } return n; };
      const rect = (el) => { const b = vis(el).getBoundingClientRect(); return { l: b.left + scrollX, t: b.top + scrollY, r: b.right + scrollX, b: b.bottom + scrollY }; };
      const lineRects = [];
      const rg = document.createRange(); rg.selectNodeContents(h1);
      for (const c of rg.getClientRects()) if (c.width > 1 && c.height > 1) lineRects.push({ l: c.left + scrollX, t: c.top + scrollY, r: c.right + scrollX, b: c.bottom + scrollY });
      const targets = [...hero.querySelectorAll('img, video, canvas, svg, figure, picture, a.pub-btn, button, .pub-btn, p, [class*="art"], [class*="photo"]')]
        .filter((e) => !h1.contains(e) && !e.contains(h1) && !(e.closest('[aria-hidden="true"]')))
        .filter((e) => { const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return false; const b = e.getBoundingClientRect(); return b.width > 4 && b.height > 4; })
        // ignore tiny sr-only
        .filter((e) => { const b = e.getBoundingClientRect(); return !(b.width <= 2 || b.height <= 2); });
      const hits = [];
      for (const e of targets) {
        const t = rect(e);
        // Skip ancestors-of-other-targets wrappers: only leaf-ish nodes (figure is okay, but skip if it contains another target we test)
        for (const L of lineRects) {
          const ix = Math.min(L.r, t.r) - Math.max(L.l, t.l), iy = Math.min(L.b, t.b) - Math.max(L.t, t.t);
          if (ix > 2 && iy > Math.max(2, parseFloat(getComputedStyle(h1).fontSize) * 0.12)) { hits.push({ el: e.tagName.toLowerCase() + '.' + String(e.className).split(' ').slice(0, 2).join('.'), ix: Math.round(ix), iy: Math.round(iy) }); break; }
        }
      }
      const hr = rect(hero);
      const fontPx = parseFloat(getComputedStyle(h1).fontSize);
      const overflowX = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      // media clipped by viewport edge (right) or by hero band
      const clip = [];
      for (const e of targets.filter((x) => /^(img|video|canvas|figure|picture)$/i.test(x.tagName))) {
        const b = vis(e).getBoundingClientRect(); if (b.right > innerWidth + 2 || b.left < -2) clip.push(e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]);
      }
      // hero emptiness: gap between lowest content and band bottom
      return { h1: h1.textContent.trim().slice(0, 50), fontPx, lines: lineRects.length, heroH: Math.round(hr.b - hr.t), hits, overflowX, clip };
    });
    if (shotDir) await page.screenshot({ path: `${shotDir}/${p.replace(/\//g, '_') || '_'}-${w}.png`, clip: { x: 0, y: 0, width: w, height: 900 } }).catch(() => {});
    out.push({ p, w, ...r });
    await ctx.close();
  }
  await browser.close();
  let bad = 0;
  for (const o of out) {
    const flag = (o.hits && o.hits.length) || o.overflowX > 0 || (o.clip && o.clip.length) || o.err;
    if (flag) { bad++; console.log('FAIL', o.p, o.w, JSON.stringify({ h1: o.h1, fontPx: o.fontPx, hits: o.hits, overflowX: o.overflowX, clip: o.clip, err: o.err })); }
  }
  console.log(`checked ${out.length} page-width combinations, ${bad} with collisions/overflow/clipping`);
  require('fs').writeFileSync('/tmp/audit/hero-audit.json', JSON.stringify(out, null, 1));
})();
