// Builds public/_review/index.html: before and after side by side per route.
// Usage: node scripts/creative-review/build-gallery.mjs [beforeDir] [afterDir] [outDir]
// PREVIEW BRANCH ONLY. public/_review must never be merged to main (see docs).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
const sharp = require('sharp');
const beforeDir = path.resolve(process.argv[2] || '/home/claude/cr-assets/before');
const afterDir = path.resolve(process.argv[3] || '/home/claude/cr-assets/after');
const out = path.resolve(process.argv[4] || 'public/_review');
fs.mkdirSync(path.join(out, 'img'), { recursive: true });
const before = JSON.parse(fs.readFileSync(path.join(beforeDir, 'inventory.json'), 'utf8'));
const after = JSON.parse(fs.readFileSync(path.join(afterDir, 'inventory-after.json'), 'utf8'));
const nameOf = (route) => (route === '/' ? 'home' : route.slice(1).replace(/\//g, '_'));
const routes = [...new Set(before.map((r) => r.route))];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function toWebp(src, dest, w) {
  if (!fs.existsSync(src)) return null;
  const meta = await sharp(src, { limitInputPixels: false }).metadata();
  const targetW = Math.min(w, meta.width);
  const scale = targetW / meta.width;
  let h = Math.round(meta.height * scale);
  let img = sharp(src, { limitInputPixels: false }).resize({ width: targetW });
  if (h > 16000) { img = img.extract({ left: 0, top: 0, width: targetW, height: 16000 }); h = 16000; } // webp height limit
  await img.webp({ quality: 70 }).toFile(dest);
  return { w: targetW, h };
}
const cell = (label, file, info) => file
  ? `<figure><figcaption>${esc(label)}</figcaption><img loading="lazy" decoding="async" src="img/${file}" width="${info.w}" height="${info.h}" alt="${esc(label)}"></figure>`
  : `<figure><figcaption>${esc(label)}</figcaption><p class="missing">Not captured</p></figure>`;

let rows = '';
for (const route of routes) {
  const n = nameOf(route);
  const cells = { d: [], m: [] };
  const flags = [];
  for (const [w, key, tw] of [[1440, 'd', 720], [390, 'm', 390]]) {
    for (const [suffix, label, src, dir] of [
      ['before', `Before ${w}`, `${n}-${w}.png`, beforeDir],
      ['after', `After ${w} (final state)`, `${n}-${w}.png`, afterDir],
      ['after-motion', `After ${w} (normal motion)`, `${n}-${w}-motion.png`, afterDir],
    ]) {
      const f = `${n}-${w}-${suffix}.webp`;
      const info = await toWebp(path.join(dir, src), path.join(out, 'img', f), tw);
      cells[key].push(cell(label, info ? f : null, info));
    }
    const a = after.find((r) => r.route === route && r.width === w && r.pass === 'final');
    if (a && a.overflowX) flags.push(`horizontal overflow at ${w}`);
    if (a && a.status && a.status >= 400) flags.push(`status ${a.status}`);
  }
  rows += `<section id="${esc(n)}"><h2><a href="${esc(route)}">${esc(route)}</a></h2>${flags.length ? `<p class="flag">${esc(flags.join('; '))}</p>` : ''}<div class="row desktop">${cells.d.join('')}</div><div class="row mobile">${cells.m.join('')}</div></section>`;
}
const html = `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>SHIFTUP creative review gallery</title>
<style>body{margin:0;background:#101211;color:#f5f4ef;font:16px/1.5 Inter,system-ui,sans-serif}header,section{padding:24px;max-width:2400px;margin:0 auto}h1{font-size:28px;margin:0 0 8px}h2{font-size:20px;margin:32px 0 8px}a{color:#c6ff1a}.row{display:flex;gap:16px;overflow-x:auto;align-items:flex-start;padding-bottom:12px}figure{margin:0;flex:0 0 auto}figcaption{font-size:13px;color:#b9bdb6;margin-bottom:4px}img{display:block;max-width:none;border:1px solid #252925}.mobile img{max-width:390px}.missing{color:#b9bdb6}.flag{color:#ffb4a8}nav a{margin-right:12px;font-size:13px}</style></head><body><header><h1>SHIFTUP creative review gallery</h1><p>Preview branch only. Before and after at equal widths. Final state uses reduced motion so every reveal is complete; the normal-motion pass skips the preloader and scrolls the page. Product images are synthetic fixtures. Not for merging to main.</p><nav>${routes.map((r) => `<a href="#${esc(nameOf(r))}">${esc(r)}</a>`).join('')}</nav></header>${rows}</body></html>`;
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('gallery written', routes.length, 'routes');
