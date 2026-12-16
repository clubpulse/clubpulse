// Procedural PBR textures for the ground, written for this app: no third-party images, so there is no licence to carry.
// Everything is made once, on first use, at modest sizes (phones), from a seeded generator so every device draws the same ground.
import * as THREE from 'three';
import { PITCH_LENGTH, STUMPS_Y_BATTER, STUMPS_Y_BOWLER, POPPING_CREASE_OFFSET } from '@/lib/net-lab/contest/constants';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Periodic value noise: tiles every `period` cells, so a texture made from it repeats without seams. */
function noiseField(seed: number, period: number) {
  const r = rng(seed), g = new Float32Array(period * period);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const at = (x: number, y: number) => g[(((y % period) + period) % period) * period + (((x % period) + period) % period)];
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}

function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return { c, g: c.getContext('2d', { willReadFrequently: true })! }; }

/** A tangent-space normal map from a height field (values 0..1). */
function normalFrom(height: Float32Array, w: number, h: number, strength: number, wrap: boolean): THREE.CanvasTexture {
  const { c, g } = canvas(w, h), img = g.createImageData(w, h), px = (x: number, y: number) => {
    if (wrap) return height[((y + h) % h) * w + ((x + w) % w)];
    return height[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (px(x + 1, y) - px(x - 1, y)) * strength, dy = (px(x, y + 1) - px(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

export type GrassMaps = { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture };

/** Outfield grass: soft patches of colour, fine blade grain and a blade-height normal map. Tiles every 512 px (4 m on the ground). */
export function grassMaps(): GrassMaps {
  const N = 512, n1 = noiseField(11, 8), n2 = noiseField(23, 32), n3 = noiseField(37, 128), n4 = noiseField(41, 256);
  const { c, g } = canvas(N, N), img = g.createImageData(N, N), h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N;
    const patch = n1(u * 8, v * 8) * 0.55 + n2(u * 32, v * 32) * 0.45;
    const grain = n3(u * 128, v * 128) * 0.5 + n4(u * 256, v * 256) * 0.5;
    const streak = n4(u * 256, v * 40);
    const t = patch * 0.8 + grain * 0.35 - 0.12;
    // English outfield: deep green with yellower and bluer patches, never one flat green
    const r = 46 + t * 54 + streak * 8, gr = 84 + t * 66 + streak * 10, b = 34 + t * 28;
    const i = (y * N + x) * 4;
    img.data[i] = r; img.data[i + 1] = gr; img.data[i + 2] = b; img.data[i + 3] = 255;
    h[y * N + x] = grain * 0.7 + streak * 0.3;
  }
  g.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(c);
  for (const t of [map]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; }
  const normalMap = normalFrom(h, N, N, 2.4, true);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  return { map, normalMap };
}

export const PITCH_W = 3.05;
export const PITCH_L = PITCH_LENGTH + 2.44;

/** Pitch texture space: ground (x, y) in metres to canvas pixels. Row 0 is the batter's far end, so the plane rotates onto the ground without mirroring. */
export function pitchPx(w: number, h: number) {
  return (x: number, y: number): [number, number] => [((-x + PITCH_W / 2) / PITCH_W) * w, ((y + PITCH_L / 2) / PITCH_L) * h];
}

export type PitchMaps = { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture };

/** A dry, slightly cracked pitch: straw colour, worn and scuffed ends, the bowler's footmarks, a rough outside off stump, fine cracks. */
export function pitchMaps(): PitchMaps {
  const W = 512, H = Math.round(W * (PITCH_L / PITCH_W)), r = rng(7), P = pitchPx(W, H), ppm = W / PITCH_W;
  const lo = noiseField(5, 16), lo2 = noiseField(9, 48);
  const { c, g } = canvas(W, H), { g: hg } = canvas(W, H);
  // base: low-res colour noise scaled up so the blotches are soft
  const sw = 96, sh = Math.round(sw * (PITCH_L / PITCH_W)), { c: sc, g: sg } = canvas(sw, sh), si = sg.createImageData(sw, sh);
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
    const t = lo(x / sw * 6, y / sh * 36) * 0.6 + lo2(x / sw * 18, y / sh * 108) * 0.4;
    const along = Math.abs((y / sh) - 0.5) * 2; // 0 at the middle, 1 at the ends
    const i = (y * sw + x) * 4;
    si.data[i] = 196 + t * 26 - along * 8; si.data[i + 1] = 174 + t * 24 - along * 6; si.data[i + 2] = 124 + t * 20 - along * 12; si.data[i + 3] = 255;
  }
  sg.putImageData(si, 0, 0);
  g.imageSmoothingEnabled = true; g.drawImage(sc, 0, 0, W, H);
  hg.fillStyle = '#808080'; hg.fillRect(0, 0, W, H);

  const patch = (x: number, y: number, rx: number, ry: number, col: string, a: number, hv: number) => {
    const [cx, cy] = P(x, y);
    for (const [ctx, fill, ga] of [[g, col, a], [hg, hv < 0 ? '#000' : '#fff', Math.abs(hv)]] as const) {
      const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, ry * ppm);
      ctx.save(); ctx.translate(cx, cy); ctx.scale(rx / ry, 1); ctx.translate(-cx, -cy);
      gr.addColorStop(0, fill); gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = ga; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, ry * ppm, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  };
  // the grass at the edges and a darker, scuffed worn strip at each end
  const edge = g.createLinearGradient(0, 0, W, 0);
  edge.addColorStop(0, 'rgba(70,110,45,0.55)'); edge.addColorStop(0.045, 'rgba(70,110,45,0)'); edge.addColorStop(0.955, 'rgba(70,110,45,0)'); edge.addColorStop(1, 'rgba(70,110,45,0.55)');
  g.fillStyle = edge; g.fillRect(0, 0, W, H);
  const endGrass = g.createLinearGradient(0, 0, 0, H);
  endGrass.addColorStop(0, 'rgba(78,112,52,0.65)'); endGrass.addColorStop(0.045, 'rgba(78,112,52,0)'); endGrass.addColorStop(0.955, 'rgba(78,112,52,0)'); endGrass.addColorStop(1, 'rgba(78,112,52,0.65)');
  g.fillStyle = endGrass; g.fillRect(0, 0, W, H);
  for (const [end, dir] of [[STUMPS_Y_BATTER, 1], [STUMPS_Y_BOWLER, -1]] as const) {
    const cy = end + dir * (POPPING_CREASE_OFFSET - 0.1);
    patch(0, cy, 0.7, 1.5, '#8A7040', 0.3, -0.25);                // worn middle at the crease
    for (const s of [-1, 1]) patch(s * 0.42, end + dir * 0.55, 0.26, 0.45, '#6E5632', 0.38, -0.4); // the footmarks (bowling end) / guard scuffs (batting end)
  }
  patch(0.45, STUMPS_Y_BATTER + 4.2, 0.55, 2.2, '#A08457', 0.45, -0.3); // rough outside off stump
  patch(-0.45, STUMPS_Y_BATTER + 4.6, 0.45, 1.8, '#A08457', 0.3, -0.2);
  patch(0.1, STUMPS_Y_BATTER + 5.5, 0.9, 1.6, '#8A7040', 0.28, -0.2);   // good length scuff

  // cracks: long jittered lines near the ends, short branching ones around good length
  const crack = (x0: number, y0: number, len: number, w: number, a: number) => {
    let [px, py] = P(x0, y0), ang = r() * Math.PI;
    g.strokeStyle = `rgba(52,40,24,${a})`; hg.strokeStyle = '#000';
    g.lineCap = hg.lineCap = 'round';
    for (let k = 0, ww = w; k < len; k++, ww *= 0.985) {
      const nx = px + Math.cos(ang) * 3.2, ny = py + Math.sin(ang) * 3.2;
      g.lineWidth = hg.lineWidth = ww; hg.globalAlpha = 0.8;
      for (const ctx of [g, hg]) { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(nx, ny); ctx.stroke(); }
      px = nx; py = ny; ang += (r() - 0.5) * 0.9;
      if (r() < 0.05 && k < len - 8) { const sx = px, sy = py, sa = ang; ang += (r() < 0.5 ? -1 : 1) * 0.9; for (let j = 0; j < 8 + r() * 8; j++) { g.lineWidth = hg.lineWidth = ww * 0.6; const mx = px + Math.cos(ang) * 3, my = py + Math.sin(ang) * 3; for (const ctx of [g, hg]) { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(mx, my); ctx.stroke(); } px = mx; py = my; ang += (r() - 0.5) * 1.1; } px = sx; py = sy; ang = sa; }
    }
    hg.globalAlpha = 1;
  };
  for (let i = 0; i < 70; i++) {
    const nearEnd = r() < 0.5, y = nearEnd ? (r() < 0.5 ? STUMPS_Y_BATTER + r() * 4.5 : STUMPS_Y_BOWLER - r() * 4.5) : STUMPS_Y_BATTER + 3 + r() * 6;
    crack((r() - 0.5) * 2.4, y, 14 + r() * 40, 0.7 + r() * 1.5, 0.35 + r() * 0.4);
  }
  // fine grain over everything
  const gi = g.getImageData(0, 0, W, H), gn = noiseField(13, 256), hd = hg.getImageData(0, 0, W, H), height = new Float32Array(W * H), rough = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = gn(x / 2, y / 2) - 0.5, i = (y * W + x) * 4, hv = hd.data[i] / 255;
    gi.data[i] *= 1 + k * 0.1; gi.data[i + 1] *= 1 + k * 0.1; gi.data[i + 2] *= 1 + k * 0.1;
    height[y * W + x] = hv * 0.85 + (gn(x * 1.3, y * 1.3) - 0.5) * 0.3 + 0.15;
    const rv = 205 + hv * 30 - (1 - hv) * 22; rough[i] = rough[i + 1] = rough[i + 2] = Math.min(255, rv); rough[i + 3] = 255;
  }
  g.putImageData(gi, 0, 0);
  const rc = canvas(W, H); rc.g.putImageData(new ImageData(rough, W, H), 0, 0);
  const map = new THREE.CanvasTexture(c), roughnessMap = new THREE.CanvasTexture(rc.c), normalMap = normalFrom(height, W, H, 2.8, false);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, roughnessMap]) t.anisotropy = 8;
  return { map, normalMap, roughnessMap };
}

/** Red leather with a faint grain, for the ball. */
export function leatherMap(): THREE.CanvasTexture {
  const N = 256, { c, g } = canvas(N, N), n = noiseField(3, 64), img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = n(x / 4, y / 4), i = (y * N + x) * 4; img.data[i] = 150 + k * 40; img.data[i + 1] = 22 + k * 12; img.data[i + 2] = 24 + k * 10; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/** Pale willow-ash grain for the stumps and bails. */
export function woodMap(): THREE.CanvasTexture {
  const { c, g } = canvas(64, 256), n = noiseField(17, 64);
  g.fillStyle = '#E9DDBF'; g.fillRect(0, 0, 64, 256);
  for (let x = 0; x < 64; x++) { g.fillStyle = `rgba(150,120,70,${0.05 + n(x * 0.7, 3) * 0.18})`; g.fillRect(x, 0, 1, 256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** A soft round blob for contact and ball shadows. */
export function blobMap(): THREE.CanvasTexture {
  const { c, g } = canvas(64, 64), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,0.8)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.38)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/** A soft sky gradient, hazy at the horizon. */
export function skyMap(): THREE.CanvasTexture {
  const { c, g } = canvas(8, 512), gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#3F7FC2'); gr.addColorStop(0.45, '#79B1E0'); gr.addColorStop(0.78, '#BFDCF0'); gr.addColorStop(1, '#E6EEF2');
  g.fillStyle = gr; g.fillRect(0, 0, 8, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** The stands beyond the rope: muted seating and a soft crowd, dark at the top, fading into the haze. */
export function standsMap(): THREE.CanvasTexture {
  const { c, g } = canvas(2048, 256), r = rng(99);
  const base = g.createLinearGradient(0, 0, 0, 256); base.addColorStop(0, '#47505F'); base.addColorStop(1, '#6A7587');
  g.fillStyle = base; g.fillRect(0, 0, 2048, 256);
  for (let row = 0; row < 18; row++) { g.fillStyle = `rgba(20,26,38,${0.18 + (row % 2) * 0.1})`; g.fillRect(0, 22 + row * 12.5, 2048, 2); }
  for (let i = 0; i < 9000; i++) { const x = r() * 2048, y = 20 + r() * 230, l = 28 + r() * 40; g.fillStyle = `hsla(${200 + r() * 50},${5 + r() * 10}%,${l + 8}%,0.4)`; g.fillRect(x, y, 3 + r() * 3, 5 + r() * 4); }
  const sh = g.createLinearGradient(0, 0, 0, 256); sh.addColorStop(0, 'rgba(14,18,28,0.6)'); sh.addColorStop(0.35, 'rgba(14,18,28,0.05)'); sh.addColorStop(1, 'rgba(180,200,215,0.3)');
  g.fillStyle = sh; g.fillRect(0, 0, 2048, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
