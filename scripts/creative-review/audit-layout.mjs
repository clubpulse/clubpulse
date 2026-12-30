#!/usr/bin/env node
/**
 * Layout audit for the public pages (creative redesign).
 *
 * Usage: node scripts/creative-review/audit-layout.mjs <baseUrl> [--routes=/a,/b] [--widths=1440,390] [--motion] [--frames=dir] [--json=file]
 *
 * For every route at every width the page is scrolled through (so lazy images load) and checked for:
 *   overlap  text boxes of different elements that intersect
 *   clip     text cut by an ancestor with overflow hidden/clip/auto, or scrollWidth > clientWidth with hidden overflow
 *   outside  text partly outside the viewport horizontally
 *   tight    multi-line headings whose line pitch is below 0.9 of the font size (ascender and descender collision risk)
 *   image    visible images that did not load
 *   hscroll  document wider than the viewport
 *   small    text below 11px (rendered size)
 *   crop     product captures shown cropped (reported so the frame can be viewed; set --frames to save a PNG of each)
 * Default pass uses reduced motion (all content in its final state). --motion adds a pass with normal motion,
 * where the homepage opening is skipped first. Exits 1 when there are findings.
 * Playwright is resolved from /opt/npm-tools or the repo.
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
let chromium;
for (const p of ['playwright', '/opt/npm-tools/node_modules/playwright']) {
  try { ({ chromium } = require(p)); break; } catch { /* try next */ }
}
if (!chromium) { console.error('Playwright not found'); process.exit(2); }

const args = process.argv.slice(2);
const base = (args.find((a) => !a.startsWith('--')) ?? 'http://localhost:3000').replace(/\/$/, '');
const opt = (name, dflt) => { const a = args.find((x) => x.startsWith(`--${name}=`)); return a ? a.slice(name.length + 3) : dflt; };
const ROUTES = opt('routes', [
  '/', '/pillars/analysis', '/pillars/academy', '/pillars/wellness', '/pillars/community',
  '/roles/players', '/roles/coaches', '/roles/parents', '/pricing', '/pricing?tab=clubs', '/scores',
  '/safeguarding', '/safeguarding/upload-consent', '/faq', '/about', '/our-story', '/contact', '/support',
  '/get-started', '/auth/sign-in', '/auth/sign-up', '/privacy', '/terms', '/refunds', '/scratch-card-rules',
  '/this-page-does-not-exist', '/analyse',
].join(',')).split(',');
const WIDTHS = opt('widths', '1920,1440,1024,768,390,320').split(',').map(Number);
const MOTION = args.includes('--motion');
const FRAMES = opt('frames', '');
const JSON_OUT = opt('json', '');
if (FRAMES) fs.mkdirSync(FRAMES, { recursive: true });

/** Runs in the page. Returns findings for the current viewport. */
function inPage() {
  const out = [];
  const vw = window.innerWidth;
  const sx = window.scrollX, sy = window.scrollY;
  const short = (el) => {
    const tag = el.tagName.toLowerCase();
    const cls = typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    return tag + cls;
  };
  const textOf = (el) => (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const visible = (el) => {
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse') return false;
      if (parseFloat(cs.opacity) === 0) return false;
      if (n.hasAttribute('hidden') || n.getAttribute('aria-hidden') === 'true' && n.matches('[data-marquee],.pub-marquee')) return false;
      // visually hidden (screen-reader only) content: clipped to a 1px box
      if (n.clientWidth <= 1 && n.clientHeight <= 1 && (cs.overflow === 'hidden' || cs.clip !== 'auto' || cs.clipPath !== 'none')) return false;
    }
    return true;
  };
  const inFixed = (el) => { for (let n = el; n && n.nodeType === 1; n = n.parentElement) { if (getComputedStyle(n).position === 'fixed') return true; } return false; };

  // Text runs: one per text node (HTML) and per <text> (SVG)
  const runs = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!/\S/.test(n.nodeValue)) continue;
    const el = n.parentElement;
    if (!el || el.closest('script,style,noscript,svg text,option,textarea,[data-audit-skip]')) continue;
    if (!visible(el) || inFixed(el)) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    const rects = [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
    if (!rects.length) continue;
    runs.push({ el, kind: 'html', rects: rects.map((r) => ({ l: r.left + sx, t: r.top + sy, r: r.right + sx, b: r.bottom + sy })), fs: parseFloat(getComputedStyle(el).fontSize) });
  }
  for (const t of document.querySelectorAll('svg text')) {
    if (!/\S/.test(t.textContent) || !visible(t) || inFixed(t)) continue;
    const r = t.getBoundingClientRect(); if (r.width < 1) continue;
    const ctm = t.getScreenCTM(); const scale = ctm ? Math.hypot(ctm.a, ctm.b) : 1;
    runs.push({ el: t, kind: 'svg', rects: [{ l: r.left + sx, t: r.top + sy, r: r.right + sx, b: r.bottom + sy }], fs: parseFloat(getComputedStyle(t).fontSize) * scale });
  }

  // small
  for (const r of runs) { if (r.fs < 10.9) out.push({ type: 'small', what: `${short(r.el)} "${textOf(r.el)}"`, detail: `${r.fs.toFixed(1)}px` }); }

  // overlap: shrink each line box to the glyph area (15% off top and bottom), compare runs of different elements
  const boxes = [];
  runs.forEach((run, i) => run.rects.forEach((q) => {
    const h = q.b - q.t; const pad = run.kind === 'html' ? h * 0.17 : h * 0.1;
    boxes.push({ i, l: q.l, t: q.t + pad, r: q.r, b: q.b - pad });
  }));
  boxes.sort((a, b) => a.t - b.t);
  const seen = new Set();
  for (let a = 0; a < boxes.length; a++) {
    for (let b = a + 1; b < boxes.length && boxes[b].t < boxes[a].b - 3; b++) {
      const A = boxes[a], B = boxes[b];
      if (A.i === B.i) continue;
      const ea = runs[A.i].el, eb = runs[B.i].el;
      if (ea === eb) continue;
      const ow = Math.min(A.r, B.r) - Math.max(A.l, B.l);
      const oh = Math.min(A.b, B.b) - Math.max(A.t, B.t);
      if (ow > 4 && oh > 3) {
        const key = A.i < B.i ? `${A.i}-${B.i}` : `${B.i}-${A.i}`;
        if (seen.has(key)) continue; seen.add(key);
        out.push({ type: 'overlap', what: `${short(ea)} "${textOf(ea)}" x ${short(eb)} "${textOf(eb)}"`, detail: `${Math.round(ow)}x${Math.round(oh)}px at y=${Math.round(A.t)}` });
      }
    }
  }

  // clip, outside, tight
  const clipsOf = (el) => {
    const list = [];
    for (let n = el.parentElement; n && n !== document.documentElement; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (['hidden', 'clip', 'auto', 'scroll'].includes(cs.overflowX) || ['hidden', 'clip', 'auto', 'scroll'].includes(cs.overflowY)) list.push({ n, cs });
    }
    return list;
  };
  for (const run of runs) {
    const el = run.el;
    const clips = clipsOf(el);
    const scrollableX = clips.some((c) => (c.cs.overflowX === 'auto' || c.cs.overflowX === 'scroll') && c.n.scrollWidth > c.n.clientWidth + 1);
    for (const q of run.rects) {
      const area = (q.r - q.l) * (q.b - q.t);
      // viewport
      if (!scrollableX && (q.l - sx < -1 || q.r - sx > vw + 1)) { out.push({ type: 'outside', what: `${short(el)} "${textOf(el)}"`, detail: `x ${Math.round(q.l - sx)}..${Math.round(q.r - sx)} of ${vw}` }); break; }
      // ancestor clipping
      let hit = false;
      for (const { n, cs } of clips) {
        if (cs.overflowX === 'auto' || cs.overflowX === 'scroll') continue;
        const cr = n.getBoundingClientRect();
        const cl = cr.left + sx, ct = cr.top + sy, cr2 = cr.right + sx, cb = cr.bottom + sy;
        const ix = Math.min(q.r, cr2) - Math.max(q.l, cl), iy = Math.min(q.b, cb) - Math.max(q.t, ct);
        const vis = Math.max(0, ix) * Math.max(0, iy);
        if (vis < area * 0.97 && vis > 0 && n !== document.body && getComputedStyle(el).position !== 'absolute') {
          // text only partly inside a clipping ancestor
          out.push({ type: 'clip', what: `${short(el)} "${textOf(el)}" in ${short(n)}`, detail: `${Math.round((vis / area) * 100)}% visible` }); hit = true; break;
        }
      }
      if (hit) break;
    }
    // ellipsis / hidden overflow truncation on the element itself
    const cs = getComputedStyle(el);
    if ((cs.overflow === 'hidden' || cs.textOverflow === 'ellipsis') && el.scrollWidth > el.clientWidth + 1 && !['svg'].includes(el.tagName)) {
      out.push({ type: 'clip', what: `${short(el)} "${textOf(el)}"`, detail: `scrollWidth ${el.scrollWidth} > clientWidth ${el.clientWidth}` });
    }
    // tight multi-line headings
    if (run.kind === 'html' && (/^H[1-6]$|display|title/i.test(el.tagName + ' ' + (typeof el.className === 'string' ? el.className : '')) || run.fs >= 24)) {
      const lines = new Map();
      for (const q of run.rects) lines.set(Math.round(q.t / 4), q);
      if (lines.size > 1) {
        const tops = [...lines.values()].map((q) => q.t).sort((a, b) => a - b);
        const pitch = Math.min(...tops.slice(1).map((t, i) => t - tops[i]));
        const hasDescender = /[gjpqy,;()]/.test(el.textContent || '');
        if (pitch < run.fs * (hasDescender ? 0.88 : 0.78)) out.push({ type: 'tight', what: `${short(el)} "${textOf(el)}"`, detail: `line pitch ${pitch.toFixed(1)}px for ${run.fs.toFixed(0)}px type` });
      }
    }
  }

  // images
  for (const img of document.images) {
    if (!visible(img)) continue;
    const r = img.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    if (!(img.complete && img.naturalWidth > 0)) out.push({ type: 'image', what: img.currentSrc || img.src, detail: 'not loaded' });
  }

  // hscroll
  const dw = document.documentElement.scrollWidth - vw;
  if (dw > 0) out.push({ type: 'hscroll', what: 'document', detail: `${dw}px wider than the viewport` });

  // crops: product frames that show a cropped capture
  const crops = [];
  for (const fig of document.querySelectorAll('figure.pp-shot, figure.pub-product')) {
    if (!visible(fig)) continue;
    const box = fig.querySelector('.pp-shot-box') || fig;
    const r = box.getBoundingClientRect(); if (r.width < 2) continue;
    const img = fig.querySelector('img'); if (!img) continue;
    const natural = img.naturalWidth ? `${img.naturalWidth}x${img.naturalHeight}` : '?';
    const cropped = fig.classList.contains('pp-shot');
    crops.push({ src: (img.getAttribute('src') || '').split('/').pop(), cropped, box: { x: r.left + sx, y: r.top + sy, w: r.width, h: r.height }, natural });
  }
  return { findings: out, crops };
}

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const results = [];
const passes = MOTION ? [{ name: 'reduced', reduce: true }, { name: 'motion', reduce: false }] : [{ name: 'reduced', reduce: true }];
let total = 0;

for (const pass of passes) {
  for (const w of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 700 ? 844 : 900 }, reducedMotion: pass.reduce ? 'reduce' : 'no-preference' });
    if (!pass.reduce) await ctx.addInitScript(() => { Object.defineProperty(navigator, 'webdriver', { get: () => false }); });
    const page = await ctx.newPage();
    for (const route of ROUTES) {
      const url = base + route;
      let status = 0;
      try { const resp = await page.goto(url, { waitUntil: 'networkidle', timeout: 90000 }); status = resp?.status() ?? 0; }
      catch (e) { try { await page.waitForTimeout(500); } catch { /* ignore */ } }
      if (!pass.reduce && route === '/') {
        try { const skip = page.locator('[data-skip]').first(); if (await skip.count()) await skip.click({ timeout: 4000 }); } catch { /* opening may already be done */ }
        await page.waitForTimeout(1500);
      }
      const H = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < H; y += Math.max(300, Math.floor(page.viewportSize().height * 0.6))) {
        await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(pass.reduce ? 120 : 220);
      }
      await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(500);
      const { findings, crops } = await page.evaluate(inPage);
      if (FRAMES) {
        let i = 0;
        for (const c of crops) {
          const f = path.join(FRAMES, `${pass.name}-${route.replace(/[^a-z0-9]+/gi, '_') || 'home'}-${w}-${i++}-${c.src.replace(/\.\w+$/, '')}.png`);
          await page.screenshot({ path: f, fullPage: true, clip: { x: Math.max(0, c.box.x - 8), y: Math.max(0, c.box.y - 8), width: Math.min(w, c.box.w + 16), height: c.box.h + 16 } }).catch(() => {});
        }
      }
      total += findings.length;
      results.push({ pass: pass.name, route, width: w, status, findings, crops: crops.length });
      const tag = findings.length ? `FINDINGS ${findings.length}` : 'ok';
      console.log(`[${pass.name}] ${route} @${w} ${status} ${tag}`);
      for (const f of findings) console.log(`    ${f.type}: ${f.what} (${f.detail})`);
    }
    await ctx.close();
  }
}
await browser.close();
if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(results, null, 2));
console.log(`\nTotal findings: ${total} across ${results.length} page runs`);
process.exit(total ? 1 : 0);
