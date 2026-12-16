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
  source: 'handAnchor';
  /** How the line was fitted, for the log */
  info?: string;
};

export type BatFind = ({ ok: true } & BatCandidate) | { ok: false; why: string };

/** What a clip's bat read hands to the scoring: the angle, or why there is none */
export type BatRead = {
  value: number | null;
  source: 'handAnchor' | 'none';
  lengthPx: number;
  frames: number;
  /** Full-frame normalised ends of the bat line at the frame nearest contact, for drawing */
  handle?: Pt;
  toe?: Pt;
  /** Why no bat was used, one line per rejected frame */
  why: string[];
};

/** A bat shorter than this share of the batter's height is not taken for a bat */
export const MIN_BAT_SHARE = 0.15;
/** A far batter (about 8% of the picture's height at 25 yards) shows a bat of only a few pixels more, blurred; the bat is still about half the batter's height, so the line may be this much shorter. */
export const MIN_BAT_SHARE_FAR = 0.09;
/** Batters this share of the picture's height or more use the full threshold; at 8% or less, the far one; in between, a straight line. */
const NEAR_FRACTION = 0.2, FAR_FRACTION = 0.08;

/** The shortest line, as a share of the batter's height, taken for a bat when the batter fills `batterFraction` of the picture's height. */
export function minBatShare(batterFraction: number): number {
  if (!Number.isFinite(batterFraction) || batterFraction >= NEAR_FRACTION) return MIN_BAT_SHARE;
  if (batterFraction <= FAR_FRACTION) return MIN_BAT_SHARE_FAR;
  return MIN_BAT_SHARE_FAR + ((batterFraction - FAR_FRACTION) / (NEAR_FRACTION - FAR_FRACTION)) * (MIN_BAT_SHARE - MIN_BAT_SHARE_FAR);
}
/** Directions this close to the way an elbow lies from the hands are the forearm, not the bat */
const ARM_EXCLUDE_DEG = 15;
/** A second direction this much apart that scores nearly as well makes the pick ambiguous */
const RIVAL_DEG = 15;
const RIVAL_RATIO = 0.8;
const MIN_STRENGTH = 1.5;
/** A line with more than this share of its length on the shoulders/torso polygon (grown by BODY_MARGIN of the batter's height) is the body */
const BODY_SHARE = 0.6;
const BODY_MARGIN = 0.03;

function distToSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const u = len2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2)) : 0;
  return Math.hypot(p.x - (a.x + u * dx), p.y - (a.y + u * dy));
}

/** Inside the polygon, or within margin of its edge */
export function nearPolygon(p: Pt, poly: Pt[], margin: number): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
    if (distToSegment(p, a, b) <= margin) return true;
  }
  return inside;
}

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

type Scored = { theta: number; score: number; start: number; end: number; strength: number; anchor: Pt; wi: number; sign: number };

const rad = (deg: number) => (deg * Math.PI) / 180;
const angleGap = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

export function findBatLine(
  gray: Gray,
  anchor: Pt,
  opts: {
    /** The batter's height in this picture's pixels */
    batterPx: number;
    /** Only look inside this box */
    area?: { x: number; y: number; w: number; h: number };
    /** Points the bat does not run toward: the elbows */
    avoid?: Pt[];
    source?: 'handAnchor';
    /** The shoulders and hips polygon in this picture's pixels: a line along it is the body, not the bat */
    body?: Pt[];
    /** The shortest line, as a share of the batter's height. Default MIN_BAT_SHARE; far batters pass minBatShare(). */
    minShare?: number;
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
  const offsets = [0, -0.01 * H, 0.01 * H, -0.02 * H, 0.02 * H, -0.03 * H, 0.03 * H, -0.045 * H, 0.045 * H];
  const s0 = Math.max(2, 0.02 * H);
  const startWindow = 0.1 * H;
  const maxGap = Math.max(3, 0.02 * H);
  const avoidDirs = (opts.avoid ?? []).map((p) => (Math.atan2(p.x - anchor.x, p.y - anchor.y) * 180) / Math.PI);

  const body = opts.body && opts.body.length >= 3 ? opts.body : null;
  const bodyCentre = body ? { x: body.reduce((q, p) => q + p.x, 0) / body.length, y: body.reduce((q, p) => q + p.y, 0) / body.length } : null;
  /** Why a candidate run lies on the body, or null when it is clear of it */
  const onBody = (a0: Pt, d: Pt, start: number, end: number): string | null => {
    if (!body || !bodyCentre) return null;
    const margin = BODY_MARGIN * H;
    const at = (q: number): Pt => ({ x: a0.x + d.x * q, y: a0.y + d.y * q });
    const n = 12;
    let inside = 0;
    for (let i = 0; i <= n; i++) if (nearPolygon(at(start + ((end - start) * i) / n), body, margin)) inside += 1;
    if (inside / (n + 1) > BODY_SHARE) return 'runs along the shoulders or torso';
    const toe = at(end), handle = at(start);
    if (nearPolygon(toe, body, margin)) return 'its far end is still on the body';
    // The bat leaves the hands away from the body: its far end is clearly further out than the hands
    if (Math.hypot(toe.x - bodyCentre.x, toe.y - bodyCentre.y) < Math.hypot(handle.x - bodyCentre.x, handle.y - bodyCentre.y) + 0.3 * (end - start)) return 'does not extend away from the body';
    return null;
  };

  let bodyWhy = '';
  const scoreRay = (theta: number): Scored | null => {
    const d = { x: Math.sin(rad(theta)), y: Math.cos(rad(theta)) };
    const n = { x: -d.y, y: d.x };
    let best: Scored | null = null;
    for (const off of offsets) {
      const a0 = { x: anchor.x + n.x * off, y: anchor.y + n.y * off };
      const steps = Math.floor(radius - s0);
      if (steps < 8) continue;
      // va/vb[wi][s]: edge strength just either side of the ray at width wi. A bat has an edge on BOTH sides, so a
      // sample only counts as much as the weaker of the two: a single edge (the side of a bat, a limb) scores nothing.
      const va = widths.map(() => new Float32Array(steps).fill(Number.NaN));
      const vb = widths.map(() => new Float32Array(steps).fill(Number.NaN));
      const totals = widths.map(() => 0);
      for (let s = 0; s < steps; s++) {
        const p = { x: a0.x + d.x * (s0 + s), y: a0.y + d.y * (s0 + s) };
        if (!inArea(p)) continue;
        widths.forEach((wd, wi) => {
          const g1 = grad(p.x - n.x * wd, p.y - n.y * wd);
          const g2 = grad(p.x + n.x * wd, p.y + n.y * wd);
          if (!g1 || !g2) return;
          va[wi][s] = g1.x * n.x + g1.y * n.y;
          vb[wi][s] = -(g2.x * n.x + g2.y * n.y);
          totals[wi] += va[wi][s] + vb[wi][s];
        });
      }
      for (let wi = 0; wi < widths.length; wi++) {
        const sign = totals[wi] >= 0 ? 1 : -1;
        const v = [0, 0, 0].map((_, k) => (k === wi ? Float32Array.from(va[wi], (a, i) => Math.min(sign * a, sign * vb[wi][i])) : new Float32Array(0)));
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
          const val = v[wi][s];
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
        if (!best || score > best.score) {
          const bad = onBody(a0, d, s0 + bestRun.start, s0 + bestRun.end);
          if (bad) { if (!bodyWhy) bodyWhy = bad; continue; }
          best = { theta, score, start: s0 + bestRun.start, end: s0 + bestRun.end, strength, anchor: a0, wi, sign };
        }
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
  if (coarse.length === 0) return { ok: false, why: bodyWhy ? `only lines on the body (${bodyWhy})` : 'no straight edge starts at the hands' };
  let best = coarse.reduce((a, b) => (b.score > a.score ? b : a));
  // Refine around the winner
  for (let delta = -2; delta <= 2; delta += 0.5) {
    if (delta === 0) continue;
    const scored = scoreRay(best.theta + delta);
    if (scored && scored.score > best.score) best = scored;
  }
  const length = best.end - best.start;
  const minShare = opts.minShare ?? MIN_BAT_SHARE;
  if (length < minShare * H) return { ok: false, why: `line too short (${Math.round(length)} px, need ${Math.round(minShare * H)})` };
  if (best.strength < MIN_STRENGTH) return { ok: false, why: `edges too weak, blurred (${best.strength.toFixed(2)} of noise)` };
  const rival = coarse.filter((c) => angleGap(c.theta, best.theta) > RIVAL_DEG).reduce((a, b) => (b.score > a ? b.score : a), 0);
  if (rival > RIVAL_RATIO * best.score) return { ok: false, why: `several candidate lines (${best.theta.toFixed(0)} and another near as strong)` };
  const d = { x: Math.sin(rad(best.theta)), y: Math.cos(rad(best.theta)) };
  let handle = { x: best.anchor.x + d.x * best.start, y: best.anchor.y + d.y * best.start };
  let toe = { x: best.anchor.x + d.x * best.end, y: best.anchor.y + d.y * best.end };
  let dir = d;
  let fitted = false;
  let offSpread = 0;
  // The ray only says roughly where the bat is. Fit the bat's CENTRE line: at each step along it, find the point
  // across the ray where both long edges answer most strongly (the midline between them), then fit a straight
  // line through those midpoints (principal axis). The angle comes from that fit, not from the ray's grid.
  const n0 = { x: -d.y, y: d.x };
  const wd = widths[best.wi];
  const reach = 0.04 * H;
  const mids: Pt[] = [];
  const offs: number[] = [];
  for (let s = best.start; s <= best.end; s += 1) {
    const base = { x: best.anchor.x + d.x * s, y: best.anchor.y + d.y * s };
    const resp: { o: number; m: number }[] = [];
    let top = -Infinity;
    for (let o = -reach; o <= reach; o += 0.5) {
      const q = { x: base.x + n0.x * o, y: base.y + n0.y * o };
      const g1 = grad(q.x - n0.x * wd, q.y - n0.y * wd);
      const g2 = grad(q.x + n0.x * wd, q.y + n0.y * wd);
      if (!g1 || !g2) continue;
      const m = Math.min(best.sign * (g1.x * n0.x + g1.y * n0.y), best.sign * -(g2.x * n0.x + g2.y * n0.y));
      resp.push({ o, m });
      if (m > top) top = m;
    }
    if (top > tau) {
      // Sub-pixel: the response-weighted centre of the peak, not the grid step with the highest value
      const peak = resp.filter((r) => r.m >= 0.6 * top);
      const wsum = peak.reduce((q, r) => q + r.m, 0);
      const at = peak.reduce((q, r) => q + r.o * r.m, 0) / wsum;
      offs.push(at);
      mids.push({ x: base.x + n0.x * at, y: base.y + n0.y * at });
    }
  }
  if (mids.length >= 0.6 * (best.end - best.start)) {
    const mx = mids.reduce((q, p) => q + p.x, 0) / mids.length, my = mids.reduce((q, p) => q + p.y, 0) / mids.length;
    let sxx = 0, syy = 0, sxy = 0;
    for (const p of mids) { sxx += (p.x - mx) ** 2; syy += (p.y - my) ** 2; sxy += (p.x - mx) * (p.y - my); }
    const phi = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    let fit = { x: Math.cos(phi), y: Math.sin(phi) };
    if (fit.x * d.x + fit.y * d.y < 0) fit = { x: -fit.x, y: -fit.y };
    // Only trust the fit when it stays near the ray's direction
    if (angleGap((Math.atan2(fit.x, fit.y) * 180) / Math.PI, best.theta) <= 12) {
      const along = (p: Pt) => (p.x - mx) * fit.x + (p.y - my) * fit.y;
      const lo = Math.min(...mids.map(along)), hi = Math.max(...mids.map(along));
      handle = { x: mx + fit.x * lo, y: my + fit.y * lo };
      toe = { x: mx + fit.x * hi, y: my + fit.y * hi };
      dir = fit;
      fitted = true;
      const meanOff = offs.reduce((q, v) => q + v, 0) / offs.length;
      offSpread = Math.sqrt(offs.reduce((q, v) => q + (v - meanOff) ** 2, 0) / offs.length);
    }
  }
  if (!fitted) return { ok: false, why: `no centre line confirmed (${mids.length} midpoints of ${Math.round(best.end - best.start)} steps): the angle would be the search grid's, not measured` };
  const theta = (Math.atan2(dir.x, dir.y) * 180) / Math.PI;
  const upright = ((theta % 180) + 180) % 180;
  return {
    ok: true, handle, toe, lengthPx: Math.hypot(toe.x - handle.x, toe.y - handle.y), angle: Math.min(upright, 180 - upright),
    strength: best.strength, source: opts.source ?? 'handAnchor',
    info: `ray ${best.theta.toFixed(1)} fit ${theta.toFixed(1)} mids ${mids.length} spread ${offSpread.toFixed(2)}`,
  };
}

/** A frame's line must have at least this much edge strength (times the noise floor) to count */
export const MIN_FRAME_STRENGTH = 2;
/** Frames whose angle is further than this from the median of all the frames are left out */
export const AGREE_DEGREES = 10;
/** Agreeing frames further apart than this are not averaged; the frames near contact are used instead */
export const SPREAD_DEGREES = 4;
/** A frame this close to contact (seconds) is the bat at contact */
export const NEAR_CONTACT_SECONDS = 0.034;

type FrameBat = { angle: number; strength: number; lengthPx: number; handle: Pt; toe: Pt; source: 'handAnchor'; time: number };

/**
 * The bat angle over the frames that agree. Frames are judged by angle, not by each other's strength: a frame
 * counts when its edges are above a modest floor and its angle is within AGREE_DEGREES of the median angle.
 * The reading is the strength-weighted mean of those frames, and the drawn line is built from that reading
 * (mean handle, that angle, mean length), so the picture shows what the number says. `size` converts the
 * normalised ends to pixels (default square).
 */
export function combineBatFrames(frames: FrameBat[], contact: number, whys: string[], total: number, size: { w: number; h: number } = { w: 1, h: 1 }): BatRead {
  const none = (extra: string): BatRead => ({ value: null, source: 'none', lengthPx: 0, frames: frames.length, why: [...whys, extra] });
  if (frames.length < 1) return none(`no frame of ${total} had a bat line`);
  const strong = frames.filter((f) => f.strength >= MIN_FRAME_STRENGTH);
  if (strong.length < 1) return none(`no frame above the strength floor (${frames.length} found)`);
  const near = strong.filter((f) => Math.abs(f.time - contact) <= NEAR_CONTACT_SECONDS);
  const sorted = strong.map((f) => f.angle).sort((a, b) => a - b);
  const mid = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
  let agree = strong.filter((f) => Math.abs(f.angle - mid) <= AGREE_DEGREES);
  const spread = agree.length ? Math.max(...agree.map((f) => f.angle)) - Math.min(...agree.map((f) => f.angle)) : 0;
  // Frames that disagree by more than SPREAD_DEGREES are not averaged: the bat at contact is what counts
  if (agree.length < 2 || spread > SPREAD_DEGREES) {
    if (near.length === 0) return none(agree.length < 2 ? `frames disagree or are alone (${sorted.map((a) => a.toFixed(0)).join(', ')} degrees) and none is within ${NEAR_CONTACT_SECONDS} s of contact` : `frames spread ${spread.toFixed(1)} degrees and none is within ${NEAR_CONTACT_SECONDS} s of contact`);
    agree = near;
  }
  const weight = agree.reduce((q, f) => q + f.strength, 0);
  const value = agree.reduce((q, f) => q + f.angle * f.strength, 0) / weight;
  // Which way the bat points: the mean direction of the frames' lines (handle to toe), in pixels
  const dir = agree.reduce((q, f) => ({ x: q.x + (f.toe.x - f.handle.x) * size.w, y: q.y + (f.toe.y - f.handle.y) * size.h }), { x: 0, y: 0 });
  const sx = dir.x >= 0 ? 1 : -1, sy = dir.y >= 0 ? 1 : -1;
  const a = (value * Math.PI) / 180;
  const unit = { x: sx * Math.sin(a), y: sy * Math.cos(a) };
  const handle = { x: agree.reduce((q, f) => q + f.handle.x * f.strength, 0) / weight, y: agree.reduce((q, f) => q + f.handle.y * f.strength, 0) / weight };
  const lengths = agree.map((f) => f.lengthPx).sort((p, q) => p - q);
  const length = lengths[Math.floor(lengths.length / 2)];
  const toe = { x: handle.x + (unit.x * length) / size.w, y: handle.y + (unit.y * length) / size.h };
  const nearest = agree.reduce((p, q) => (Math.abs(q.time - contact) < Math.abs(p.time - contact) ? q : p));
  return { value: Math.round(value * 10) / 10, source: nearest.source, lengthPx: Math.round(length), frames: agree.length, handle, toe, why: whys };
}
