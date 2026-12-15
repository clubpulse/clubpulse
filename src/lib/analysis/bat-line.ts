/**
 * Finding the bat itself in a picture, so its angle can be read like a protractor instead of from the wrists
 * (on a far, blurred clip the wrists sit a few pixels apart and say little about where the bat points).
 *
 * The input is a small grey picture around the batter's hands. The bat is a long, straight, two-edged strip that
 * starts at the hands. For each direction out from the hands, edge strength is sampled either side of the ray; a
 * bat gives strong edges of opposite sign on both sides for a long stretch. The direction with the longest
 * stretch wins, as long as it is long enough, strong enough and not matched by a second, different direction.
 * Anything less is rejected with a reason: a number is only given when a bat line is really there.
 */

export type Pt = { x: number; y: number };

export type Gray = { data: ArrayLike<number>; width: number; height: number };

export type BatCandidate = {
  /** The end at the hands, and the far end (the toe), in the picture's pixels */
  handle: Pt;
  toe: Pt;
  lengthPx: number;
  /** Degrees from vertical in the picture plane, 0 (straight up and down) to 90 (level) */
  angle: number;
  /** Mean edge strength along the line, as a multiple of the noise floor */
  strength: number;
  source: 'batBox' | 'handAnchor';
};

export type BatFind = ({ ok: true } & BatCandidate) | { ok: false; why: string };

/** What a clip's bat read hands to the scoring: the angle, or why there is none */
export type BatRead = {
  value: number | null;
  source: 'batBox' | 'handAnchor' | 'none';
  lengthPx: number;
  frames: number;
  /** Full-frame normalised ends of the bat line at the frame nearest contact, for drawing */
  handle?: Pt;
  toe?: Pt;
  /** Why no bat was used, one line per rejected frame */
  why: string[];
};

/** A bat shorter than this share of the batter's height is not taken for a bat */
export const MIN_BAT_SHARE = 0.2;
/** Directions this close to the way an elbow lies from the hands are the forearm, not the bat */
const ARM_EXCLUDE_DEG = 15;
/** A second direction this much apart that scores nearly as well makes the pick ambiguous */
const RIVAL_DEG = 15;
const RIVAL_RATIO = 0.8;
const MIN_STRENGTH = 1.5;

/** Luminance of an RGBA buffer */
export function toGray(rgba: ArrayLike<number>, width: number, height: number): Float32Array {
  const out = new Float32Array(width * height);
  for (let i = 0; i < out.length; i++) out[i] = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
  return out;
}

function sobel(gray: Gray): { gx: Float32Array; gy: Float32Array } {
  const { width: w, height: h, data } = gray;
  const gx = new Float32Array(w * h);
  const gy = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const a = data[i - w - 1], b = data[i - w], c = data[i - w + 1];
      const d = data[i - 1], f = data[i + 1];
      const g = data[i + w - 1], hh = data[i + w], k = data[i + w + 1];
      gx[i] = (c + 2 * f + k) - (a + 2 * d + g);
      gy[i] = (g + 2 * hh + k) - (a + 2 * b + c);
    }
  }
  return { gx, gy };
}

type Scored = { theta: number; score: number; start: number; end: number; strength: number; anchor: Pt };

const rad = (deg: number) => (deg * Math.PI) / 180;
const angleGap = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

export function findBatLine(
  gray: Gray,
  anchor: Pt,
  opts: {
    /** The batter's height in this picture's pixels */
    batterPx: number;
    /** Only look inside this box (a detected bat box) */
    area?: { x: number; y: number; w: number; h: number };
    /** Points the bat does not run toward: the elbows */
    avoid?: Pt[];
    source?: 'batBox' | 'handAnchor';
  },
): BatFind {
  const { width: w, height: h } = gray;
  const H = Math.max(1, opts.batterPx);
  const radius = Math.min(0.5 * H, Math.hypot(w, h));
  const { gx, gy } = sobel(gray);
  const grad = (x: number, y: number): Pt | null => {
    const xi = Math.round(x), yi = Math.round(y);
    if (xi < 1 || yi < 1 || xi >= w - 1 || yi >= h - 1) return null;
    const i = yi * w + xi;
    return { x: gx[i], y: gy[i] };
  };
  // The noise floor: the median edge strength inside the search circle
  const mags: number[] = [];
  for (let y = Math.max(1, Math.floor(anchor.y - radius)); y < Math.min(h - 1, Math.ceil(anchor.y + radius)); y += 2) {
    for (let x = Math.max(1, Math.floor(anchor.x - radius)); x < Math.min(w - 1, Math.ceil(anchor.x + radius)); x += 2) {
      const i = y * w + x;
      mags.push(Math.hypot(gx[i], gy[i]));
    }
  }
  if (mags.length < 50) return { ok: false, why: 'picture too small around the hands' };
  mags.sort((a, b) => a - b);
  const noise = Math.max(mags[Math.floor(mags.length / 2)], 1);
  const tau = Math.max(2 * noise, 16);

  const widths = [0.008, 0.016, 0.03].map((f) => Math.max(1, f * H));
  const inArea = (p: Pt) => !opts.area || (p.x >= opts.area.x && p.x <= opts.area.x + opts.area.w && p.y >= opts.area.y && p.y <= opts.area.y + opts.area.h);
  const offsets = [0, -0.03 * H, 0.03 * H];
  const s0 = Math.max(2, 0.02 * H);
  const startWindow = 0.1 * H;
  const maxGap = Math.max(3, 0.02 * H);
  const avoidDirs = (opts.avoid ?? []).map((p) => (Math.atan2(p.x - anchor.x, p.y - anchor.y) * 180) / Math.PI);

  const scoreRay = (theta: number): Scored | null => {
    const d = { x: Math.sin(rad(theta)), y: Math.cos(rad(theta)) };
    const n = { x: -d.y, y: d.x };
    let best: Scored | null = null;
    for (const off of offsets) {
      const a0 = { x: anchor.x + n.x * off, y: anchor.y + n.y * off };
      const steps = Math.floor(radius - s0);
      if (steps < 8) continue;
      // v[wi][s]: signed edge strength across the ray at width wi
      const v = widths.map(() => new Float32Array(steps).fill(Number.NaN));
      const totals = widths.map(() => 0);
      for (let s = 0; s < steps; s++) {
        const p = { x: a0.x + d.x * (s0 + s), y: a0.y + d.y * (s0 + s) };
        if (!inArea(p)) continue;
        widths.forEach((wd, wi) => {
          const g1 = grad(p.x - n.x * wd, p.y - n.y * wd);
          const g2 = grad(p.x + n.x * wd, p.y + n.y * wd);
          if (!g1 || !g2) return;
          const val = (g1.x * n.x + g1.y * n.y) - (g2.x * n.x + g2.y * n.y);
          v[wi][s] = val;
          totals[wi] += val;
        });
      }
      for (let wi = 0; wi < widths.length; wi++) {
        const sign = totals[wi] >= 0 ? 1 : -1;
        // Longest run of strong samples that begins near the hands, allowing short gaps
        let runStart = -1, lastGood = -1, sum = 0, count = 0;
        let bestRun = { start: 0, end: 0, mean: 0 };
        const close = () => {
          if (runStart >= 0 && lastGood >= runStart && runStart <= startWindow - s0) {
            const length = lastGood - runStart;
            if (length > bestRun.end - bestRun.start) bestRun = { start: runStart, end: lastGood, mean: count ? sum / count : 0 };
          }
        };
        for (let s = 0; s < steps; s++) {
          const val = sign * v[wi][s];
          if (val > tau) {
            if (runStart < 0) { runStart = s; sum = 0; count = 0; }
            lastGood = s; sum += val; count += 1;
          } else if (runStart >= 0 && s - lastGood > maxGap) {
            close();
            runStart = -1;
          }
        }
        close();
        const length = bestRun.end - bestRun.start;
        if (length <= 0) continue;
        const strength = bestRun.mean / tau;
        const score = length * Math.min(strength, 3);
        if (!best || score > best.score) best = { theta, score, start: s0 + bestRun.start, end: s0 + bestRun.end, strength, anchor: a0 };
      }
    }
    return best;
  };

  const coarse: Scored[] = [];
  for (let theta = 0; theta < 360; theta += 2) {
    if (avoidDirs.some((dir) => angleGap(theta, dir) <= ARM_EXCLUDE_DEG)) continue;
    const scored = scoreRay(theta);
    if (scored) coarse.push(scored);
  }
  if (coarse.length === 0) return { ok: false, why: 'no straight edge starts at the hands' };
  let best = coarse.reduce((a, b) => (b.score > a.score ? b : a));
  // Refine around the winner
  for (let delta = -2; delta <= 2; delta += 0.5) {
    if (delta === 0) continue;
    const scored = scoreRay(best.theta + delta);
    if (scored && scored.score > best.score) best = scored;
  }
  const length = best.end - best.start;
  if (length < MIN_BAT_SHARE * H) return { ok: false, why: `line too short (${Math.round(length)} px, need ${Math.round(MIN_BAT_SHARE * H)})` };
  if (best.strength < MIN_STRENGTH) return { ok: false, why: `edges too weak, blurred (${best.strength.toFixed(2)} of noise)` };
  const rival = coarse.filter((c) => angleGap(c.theta, best.theta) > RIVAL_DEG).reduce((a, b) => (b.score > a ? b.score : a), 0);
  if (rival > RIVAL_RATIO * best.score) return { ok: false, why: `several candidate lines (${best.theta.toFixed(0)} and another near as strong)` };
  const d = { x: Math.sin(rad(best.theta)), y: Math.cos(rad(best.theta)) };
  const handle = { x: best.anchor.x + d.x * best.start, y: best.anchor.y + d.y * best.start };
  const toe = { x: best.anchor.x + d.x * best.end, y: best.anchor.y + d.y * best.end };
  const upright = ((best.theta % 180) + 180) % 180;
  return {
    ok: true, handle, toe, lengthPx: length, angle: Math.min(upright, 180 - upright),
    strength: best.strength, source: opts.source ?? 'handAnchor',
  };
}

/** Median bat angle over the clearest frames. Needs two clear frames that agree. */
export function combineBatFrames(
  frames: { angle: number; strength: number; lengthPx: number; handle: Pt; toe: Pt; source: 'batBox' | 'handAnchor'; time: number }[],
  contact: number,
  whys: string[],
  total: number,
): BatRead {
  const none = (extra: string): BatRead => ({ value: null, source: 'none', lengthPx: 0, frames: frames.length, why: [...whys, extra] });
  if (frames.length < 2) return none(`only ${frames.length} of ${total} frames had a bat line`);
  const top = Math.max(...frames.map((f) => f.strength));
  const clear = frames.filter((f) => f.strength >= 0.7 * top);
  if (clear.length < 2) return none('fewer than 2 clear frames');
  const angles = clear.map((f) => f.angle).sort((a, b) => a - b);
  if (angles[angles.length - 1] - angles[0] > 12) return none(`frames disagree (${angles[0].toFixed(0)} to ${angles[angles.length - 1].toFixed(0)} degrees)`);
  const mid = angles.length % 2 ? angles[(angles.length - 1) / 2] : (angles[angles.length / 2 - 1] + angles[angles.length / 2]) / 2;
  const show = clear.reduce((a, b) => (Math.abs(b.angle - mid) < Math.abs(a.angle - mid) || (Math.abs(b.angle - mid) === Math.abs(a.angle - mid) && Math.abs(b.time - contact) < Math.abs(a.time - contact)) ? b : a));
  return {
    value: Math.round(mid * 10) / 10, source: show.source, lengthPx: Math.round(show.lengthPx), frames: clear.length,
    handle: show.handle, toe: show.toe, why: whys,
  };
}
