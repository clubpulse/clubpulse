// Builds responsive, EXIF-free WebP variants of the cleared photography from the PRIVATE originals.
// Usage: node scripts/creative-review/build-photos.mjs /path/to/mediapack
// Originals are never copied into the repo. Output: public/site/photo/<slot>-<width>.webp and manifest.json
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const pack = process.argv[2] || '/home/claude/cr-assets/mediapack';
const out = path.resolve('public/site/photo');
fs.mkdirSync(out, { recursive: true });
const WIDTHS = [480, 768, 1200, 1920];

const SOURCES = {
  P01: { file: 'photos/lower_risk/P01_practice-nets.jpg', sha: 'e8c9db846c91ab5c19cb09becce193aad1544476c3a2f564f9e0871b206436f5', creator: 'aksinfo7 universe', url: 'https://www.pexels.com/photo/outdoor-cricket-net-practice-area-with-bright-stumps-36676877/', status: 'CLEARED for protected preview' },
  P03: { file: 'photos/lower_risk/P03_red-ball-stumps.jpg', sha: '6411e387289e5280f572b148c680d08c69d0591b1217df0cc07e5459a10a14b3', creator: 'Imtiaz Ahmed', url: 'https://www.pexels.com/photo/cricket-20652472/', status: 'CLEARED for protected preview' },
  P04: { file: 'photos/lower_risk/P04_helmet-detail.jpg', sha: '377565a4ff5da2d39028a7a6b0c817abaa90558d2690d8a506a7f9642b3ef56e', creator: 'Manoj Poosam', url: 'https://www.pexels.com/photo/close-up-of-a-blue-cricket-helmet-outdoors-30401164/', status: 'CLEARED for protected preview' },
  P11: { file: 'photos/review/P11_london-match-action.jpg', sha: '9fc5e40dadf32bf9846c55a9b79564c4a7bcae396653dedbb2f2710d0add8d60', creator: 'Riccardo Parretti', url: 'https://www.pexels.com/photo/a-person-in-white-uniform-playing-cricket-on-green-grass-field-10469894/', status: 'USED ON PROTECTED PREVIEW PENDING OWNER VENUE AND IDENTIFIABILITY CONFIRMATION; wide display only' },
};

// crop = [left, top, width, height] in source pixels. position = CSS object-position fallback.
const SLOTS = [
  { slot: 'home-hero-match', src: 'P11', crop: [1450, 0, 1937, 2421], ratio: '4/5', max: 1200, q: 68, position: '50% 50%', alt: 'An adult batter playing a shot at a club match, the ball just ahead of the bat, on a tree-lined ground', caption: 'A club match', pages: ['/'] },
  { slot: 'home-played-nets', src: 'P01', crop: [0, 0, 4150, 2767], ratio: '3/2', max: 1920, q: 66, position: '50% 50%', alt: 'An empty covered cricket net with stumps set at each end, on green artificial turf', caption: 'A practice net with stumps set', pages: ['/'] },
  { slot: 'home-played-scorebook', src: 'P03', crop: [0, 1500, 4000, 4000], ratio: '1/1', position: '50% 50%', alt: 'A red cricket ball resting on dry ground beside the base of the stumps', caption: 'Ball and stumps', pages: ['/'] },
  { slot: 'academy-drill-nets', src: 'P01', crop: [0, 100, 4150, 2594], ratio: '16/10', max: 1920, q: 64, position: '50% 40%', alt: 'A covered cricket practice net with a bat lying on green artificial turf and stumps at each end', caption: 'A practice net', pages: ['/pillars/academy'] },
  { slot: 'parents-hero-club-nets', src: 'P04', crop: [1200, 0, 3200, 4000], ratio: '4/5', max: 1200, q: 70, position: '50% 50%', alt: 'A navy blue cricket helmet with a steel face guard resting on a wall, with green foliage behind', caption: 'A batter\u2019s helmet', pages: ['/roles/parents'] },
  { slot: 'safeguarding-nets', src: 'P04', crop: [0, 0, 6000, 4000], ratio: '3/2', position: '50% 50%', alt: 'A navy blue cricket helmet with a steel face guard resting on a wall, with green foliage behind', caption: 'A batter\u2019s helmet', pages: ['/safeguarding'] },
  { slot: 'community-hero', src: 'P11', crop: [292, 0, 3228, 2421], ratio: '4/3', position: '50% 50%', alt: 'Two adult cricketers at a club match: a batter playing a shot and a wicketkeeper behind the stumps, with trees behind', caption: 'A club match', pages: ['/pillars/community'] },
];

const manifest = { generated: new Date().toISOString().slice(0, 10), note: 'Responsive WebP, EXIF stripped. Originals are private (not in the repo). Pexels licence: https://www.pexels.com/license/ (free commercial use and editing; attribution not required; do not imply endorsement by depicted people or brands).', sources: {}, slots: {} };
for (const [id, s] of Object.entries(SOURCES)) {
  const p = path.join(pack, s.file);
  const sha = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
  if (sha !== s.sha) throw new Error(`SHA-256 mismatch for ${id}: ${sha}`);
  manifest.sources[id] = { creator: s.creator, sourceUrl: s.url, licence: 'Pexels License', licenceUrl: 'https://www.pexels.com/license/', sha256Verified: true, clearance: s.status };
}
for (const d of SLOTS) {
  const s = SOURCES[d.src];
  const [l, t, w, h] = d.crop;
  const base = sharp(path.join(pack, s.file)).rotate().extract({ left: l, top: t, width: w, height: h });
  const files = [];
  for (const W of WIDTHS.filter(x => x <= (d.max ?? 1920))) {
    if (W > w && !(W === WIDTHS.find(x => x >= w))) continue;
    const width = Math.min(W, w);
    if (files.some(f => f.width === width)) continue;
    const name = `${d.slot}-${width}.webp`;
    const info = await base.clone().resize({ width }).webp({ quality: d.q ?? (width >= 1200 ? 72 : 76), effort: 5 }).toFile(path.join(out, name));
    files.push({ file: `/site/photo/${name}`, width: info.width, height: info.height, bytes: info.size });
  }
  const px = await base.clone().resize(8).blur(1).raw().toBuffer({ resolveWithObject: true });
  const avg = [0, 1, 2].map(c => Math.round(px.data.reduce((a, _, i) => i % px.info.channels === c ? a + px.data[i] : a, 0) / (px.data.length / px.info.channels)));
  manifest.slots[d.slot] = { source: d.src, ratio: d.ratio, position: d.position, alt: d.alt, caption: d.caption, creator: s.creator, sourceUrl: s.url, licence: 'Pexels License', clearance: s.status, pages: d.pages, colour: `rgb(${avg.join(',')})`, files };
  console.log(d.slot, files.map(f => `${f.width}:${(f.bytes / 1024).toFixed(0)}KB`).join(' '));
}
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
// Compact copy for the PhotoSlot component (slot id -> responsive files, alt, focus, colour).
const compact = Object.fromEntries(Object.entries(manifest.slots).map(([k, v]) => [k, { alt: v.alt, position: v.position, colour: v.colour, files: v.files.map(f => ({ src: f.file, w: f.width, h: f.height })) }]));
fs.writeFileSync(path.resolve('src/components/public/photo-manifest.json'), JSON.stringify(compact, null, 2) + '\n');
