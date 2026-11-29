import { LBW_CALIBRATION, type LbwCalibration } from './calibration';
import { behaviourOf, refitAt, searchBounce, withPrior, type BounceFit, type Pt, type Sig } from './fit';
import { BALL_RADIUS, DRAG_C, HIT_HALF_WIDTH, HIT_TOP, PITCH_LENGTH, STUMP_HALF_WIDTH, flyTo, normalCdf } from './physics';
import { profilePrior, type ProfileState } from './profile';
import { resolvePrior, type PriorTable } from './priors';
import {
  ADVISORY, type BallTrack, type Behaviour, type BowlerClass, type LbwResult, type PitchMeta, type PriorSource, type RefusalCode, type Prior,
} from './types';

export type PredictInput = {
  track: BallTrack;
  /** Where along the pitch (z, metres) the ball struck the pad, from the pad's position and the last tracked frame. */
  impactZ: number;
  /** +1 if the leg side is +x, -1 if it is -x. Without it the pitching-outside-leg check is skipped. */
  legSide?: 1 | -1;
};

export type PriorMode = 'none' | 'global' | 'pitch-type' | 'full';

export type PredictContext = {
  pitch?: PitchMeta;
  /** The match's earlier deliveries on this pitch, as measured. */
  profile?: ProfileState;
  /** Overrides the shipped priors (for example, rows loaded from the pitch_type_priors table). */
  priors?: PriorTable;
  /** `full` (default) uses the match profile, then the pitch type, then the global prior; the others are for comparing what each adds. */
  priorMode?: PriorMode;
  calibration?: LbwCalibration;
};

const DEFAULT_SIGMA: Sig = { lat: 0.025, h: 0.025, depth: 0.08 };
/** Above this speed before the bounce a delivery is taken to be pace, below it spin. */
export const PACE_SPEED = 22;
const MAX_MISSING_RUN = 2;
const MIN_VALID_SHARE = 0.7;

const refuse = (reason: RefusalCode, message: string): LbwResult => ({ ok: false, advisory: ADVISORY, reason, message: `${message} No call is made. ${ADVISORY}.` });

/** Where the ball, bounced and flying on with the given velocity, crosses the plane of the stumps. */
function atStumps(xb: number, zb: number, vq: [number, number, number], c: number): [number, number] | null {
  const f = flyTo([xb, BALL_RADIUS, zb], vq, PITCH_LENGTH, c, 0, { dt: 0.004, stopAtGround: true });
  if (f.hitGround) return null;
  return [f.p[0], f.p[1]];
}

function stumpsAndCov(f: BounceFit, c: number): { at: [number, number]; cov: [[number, number], [number, number]] } | null {
  const base = atStumps(f.x.b, f.z.b, [f.x.vq, f.y.vq, f.z.vq], c);
  if (!base) return null;
  const h = { b: 1e-3, v: 1e-2 };
  const d = (p: [number, number, number, number, number], dx: number, i: number): [number, number] | null => {
    const q = [...p] as typeof p;
    q[i] += dx;
    return atStumps(q[0], q[2], [q[1], q[4], q[3]], c);
  };
  const p0: [number, number, number, number, number] = [f.x.b, f.x.vq, f.z.b, f.z.vq, f.y.vq];
  const steps = [h.b, h.v, h.b, h.v, h.v];
  const J: [number, number][] = [];
  for (let i = 0; i < 5; i++) {
    const a = d(p0, steps[i], i);
    const b = d(p0, -steps[i], i);
    if (!a || !b) return null;
    J.push([(a[0] - b[0]) / (2 * steps[i]), (a[1] - b[1]) / (2 * steps[i])]);
  }
  // Blocks: across (xb, vqx), along (zb, vqz), up (vqy). They are independent given the bounce time.
  const cx = [[f.x.cov[0][0], f.x.cov[0][2]], [f.x.cov[2][0], f.x.cov[2][2]]];
  const cz = [[f.z.cov[0][0], f.z.cov[0][2]], [f.z.cov[2][0], f.z.cov[2][2]]];
  const cy = f.y.cov[1][1];
  const pair = (o1: 0 | 1, o2: 0 | 1) => {
    const q = (idx: [number, number], m: number[][]) => idx.reduce((acc, i, a) => acc + idx.reduce((acc2, j, b) => acc2 + J[i][o1] * m[a][b] * J[j][o2], 0), 0);
    return q([0, 1], cx) + q([2, 3], cz) + J[4][o1] * cy * J[4][o2];
  };
  return { at: base, cov: [[pair(0, 0), pair(0, 1)], [pair(1, 0), pair(1, 1)]] };
}

function bowlerClassOf(speed: number): BowlerClass {
  return speed >= PACE_SPEED ? 'pace' : 'spin';
}

/**
 * Predict whether a delivery that struck the pad would have gone on to hit the stumps, from the ball's own track before and after the bounce.
 * The post-bounce path comes from that delivery's post-bounce frames, with a prior on what this pitch does at the bounce: the match's earlier
 * deliveries when there are enough, else the pitch type's, else a global one. The range is how far the ball could be from the prediction at the
 * stumps; it is wider the less post-bounce track there is. ADVISORY ONLY.
 */
export function predictLbw(input: PredictInput, ctx: PredictContext = {}): LbwResult {
  const cal = ctx.calibration ?? LBW_CALIBRATION;
  const sig = input.track.sigma ?? DEFAULT_SIGMA;
  const { t, points } = input.track;
  const n = t.length;
  // Dropout: a lost run of frames inside the track or at its end, or too little of the track tracked at all.
  let run = 0;
  let worst = 0;
  const first = points.findIndex((p) => p !== null);
  if (first < 0) return refuse('dropout', 'The ball was not tracked.');
  for (let i = first; i < n; i++) {
    if (points[i] === null) { run++; worst = Math.max(worst, run); } else run = 0;
  }
  const valid = points.slice(first).filter((p) => p !== null).length;
  if (worst > MAX_MISSING_RUN || valid / Math.max(1, n - first) < MIN_VALID_SHARE) {
    return refuse('dropout', `The ball track drops out (${worst} frames in a row lost, ${valid} of ${n - first} frames tracked).`);
  }
  const pts: Pt[] = [];
  points.forEach((p, i) => { if (p) pts.push({ t: t[i], p }); });
  if (pts.length < 6) return refuse('too-few-frames-before', `Only ${pts.length} ball points were tracked.`);
  const search = searchBounce(pts, sig);
  if (!search) return refuse('no-bounce', 'No bounce could be found in the ball track.');
  const data = search.data;
  if (data.nPre < cal.limits.minPre) return refuse('too-few-frames-before', `Only ${data.nPre} frames before the bounce (needs ${cal.limits.minPre}).`);
  const toPad = input.impactZ - data.z.b;
  if (toPad < cal.limits.minToPad) return refuse('bounce-to-pad-too-short', `The ball bounced ${toPad.toFixed(2)} m from the pad (needs ${cal.limits.minToPad} m).`);
  if (data.nPost < cal.limits.minPost) return refuse('too-few-frames-after', `Only ${data.nPost} frames after the bounce (needs ${cal.limits.minPost}).`);
  if (data.z.vp < 5 || data.z.vq < 2 || data.z.b < 3 || data.z.b > PITCH_LENGTH || data.y.vq <= 0) return refuse('implausible-track', 'The track does not look like a bouncing ball.');

  const own = behaviourOf(data);
  const cls = bowlerClassOf(own.speedPre);
  // The prior.
  const mode = ctx.priorMode ?? 'full';
  let prior: Prior | null = null;
  let source: PriorSource = 'none';
  if (mode !== 'none') {
    const table = ctx.priors ?? cal.priors;
    const base = resolvePrior(table, mode === 'global' ? undefined : ctx.pitch, cls);
    prior = base.prior;
    source = base.source;
    if (mode === 'full' && ctx.profile) {
      const p = profilePrior(ctx.profile, cls, base.prior);
      if (p.n >= 3) { prior = p.prior; source = 'match'; }
    }
  }
  const fit = prior ? withPrior(pts, sig, search, prior) : data;
  if (!fit) return refuse('no-bounce', 'The bounce could not be fitted.');
  const main = stumpsAndCov(fit, DRAG_C);
  if (!main) return refuse('implausible-track', 'The predicted path does not reach the stumps.');
  // The bounce time is only known to about a frame fraction: move it either way, refit, and add the difference in quadrature.
  const lo = refitAt(pts, sig, fit.tb - data.sigmaTb, data, DRAG_C, prior, data);
  const hi = refitAt(pts, sig, fit.tb + data.sigmaTb, data, DRAG_C, prior, data);
  const a = lo && atStumps(lo.x.b, lo.z.b, [lo.x.vq, lo.y.vq, lo.z.vq], DRAG_C);
  const b = hi && atStumps(hi.x.b, hi.z.b, [hi.x.vq, hi.y.vq, hi.z.vq], DRAG_C);
  const dt: [number, number] = a && b ? [(a[0] - b[0]) / 2, (a[1] - b[1]) / 2] : [0, 0];
  const vx = main.cov[0][0] + dt[0] * dt[0];
  const vy = main.cov[1][1] + dt[1] * dt[1];
  const D = PITCH_LENGTH - fit.z.b;
  const sx = Math.sqrt(cal.k.x * cal.k.x * vx + (cal.k.mx * D) ** 2);
  const sy = Math.sqrt(cal.k.y * cal.k.y * vy + (cal.k.my * D) ** 2);
  const [px, py] = main.at;
  const Px = normalCdf((HIT_HALF_WIDTH - px) / sx) - normalCdf((-HIT_HALF_WIDTH - px) / sx);
  const Py = normalCdf((HIT_TOP - py) / sy);
  const probability = Math.min(1, Math.max(0, Px * Py));
  const verdict = probability >= cal.hitAbove ? 'hitting' : probability <= cal.missBelow ? 'missing' : 'inconclusive';
  const z90 = 1.645;
  const post = behaviourOf(fit);
  const kick = post.k.m;
  const behaviour: Behaviour = {
    rebound: post.e.m,
    paceLoss: 1 - post.rz.m,
    lateralKick: kick,
    deviationDeg: (Math.atan2(kick * fit.z.vp, fit.z.vq) * 180) / Math.PI,
    kind: cls === 'pace' ? 'seam' : 'turn',
    bowlerClass: cls,
  };
  const cm = (m: number) => Math.round(m * 100);
  const word = verdict === 'hitting' ? 'would have hit the stumps' : verdict === 'missing' ? 'would have missed the stumps' : 'inconclusive (too close to call)';
  return {
    ok: true,
    advisory: ADVISORY,
    verdict,
    probability,
    predicted: { x: px, y: py },
    range: { x: [px - z90 * sx, px + z90 * sx], y: [py - z90 * sy, py + z90 * sy] },
    sigma: { x: sx, y: sy },
    bounce: { x: fit.x.b, z: fit.z.b, t: fit.tb, toPad, padToStumps: PITCH_LENGTH - input.impactZ },
    behaviour,
    observation: { bowlerClass: cls, e: own.e, rz: own.rz, k: own.k, postFrames: data.nPost, toPad },
    postFrames: data.nPost,
    priorSource: source,
    pitchedOutsideLeg: input.legSide ? fit.x.b * input.legSide > STUMP_HALF_WIDTH : null,
    summary: `${ADVISORY}: ${word} (${Math.round(probability * 100)}% chance of hitting). Predicted ${cm(Math.abs(px))} cm ${px < 0 ? 'left' : 'right'} of middle stump, ${cm(py)} cm high; 90% range ${cm(px - z90 * sx)} to ${cm(px + z90 * sx)} cm across, ${cm(Math.max(0, py - z90 * sy))} to ${cm(py + z90 * sy)} cm high.`,
  };
}
