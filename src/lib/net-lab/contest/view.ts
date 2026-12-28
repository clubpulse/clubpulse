// Pure. What the screens show from a call: the words for pace, line and length, the format choices, and the two cameras
// the drawings use (the tilted ground for shots, the broadcast view for the DRS). No React here so it can be tested.

import { LOW_CONFIDENCE, IMPACT_FALLBACK_M, LENGTH_PACE_M, LENGTH_SPIN_M, SPIN_BELOW_KMH, WIDE_LEG_M, WIDE_LEG_TEST_M, WIDE_OFF_M, WIDE_OFF_TEST_M, PITCH_LENGTH, STUMPS_Y_BATTER, STUMPS_Y_BOWLER, STUMP_HALF_WIDTH, STUMP_HEIGHT } from './constants';
import type { BallCall, Format } from './types';

// ── Format choices ───────────────────────────────────────────────────────────────────────────────────────────────
export const FORMAT_KEYS = ['t20', 'one-day', 'test'] as const;
export type FormatKey = (typeof FORMAT_KEYS)[number];
export const FORMAT_LABEL: Record<FormatKey, string> = { t20: 'T20', 'one-day': 'One-day', test: 'Test' };
/** Wide lines from middle stump. T20 and One-day use the playing conditions; Test has no guideline in the Laws, so it is a lenient default. */
export const WIDE_BY_FORMAT: Record<FormatKey, Pick<Format, 'wideOffM' | 'wideLegM'>> = {
  t20: { wideOffM: WIDE_OFF_M, wideLegM: WIDE_LEG_M },
  'one-day': { wideOffM: WIDE_OFF_M, wideLegM: WIDE_LEG_M },
  test: { wideOffM: WIDE_OFF_TEST_M, wideLegM: WIDE_LEG_TEST_M },
};
export const FORMAT_NOTE: Record<FormatKey, string> = {
  t20: 'Off side wide line 0.89 m, and any ball outside leg stump is a wide.',
  'one-day': 'Off side wide line 0.89 m, and any ball outside leg stump is a wide.',
  test: "No wide guideline in the Laws: umpire's judgement (1.32 m off, 0.5 m leg).",
};
export const formatFor = (key: FormatKey): Partial<Format> => WIDE_BY_FORMAT[key];

// ── Words for the stats tiles ────────────────────────────────────────────────────────────────────────────────────
export const paceKmh = (paceMs: number | null | undefined): number | null => (paceMs == null ? null : Math.round(paceMs * 3.6));

/** Assumption: how far from the middle of the stumps counts as which line, in metres (stump half width is 0.114). */
export const LINE_EDGES = { stumps: STUMP_HALF_WIDTH, offStump: 0.35, wide: WIDE_OFF_M } as const;
export function lineLabel(x: number | null | undefined): string | null {
  if (x == null) return null;
  const a = Math.abs(x);
  if (a <= LINE_EDGES.stumps) return 'Stumps';
  if (x > 0) return a <= LINE_EDGES.offStump ? 'Off stump' : a <= LINE_EDGES.wide ? 'Outside off' : 'Wide of off';
  return a <= LINE_EDGES.offStump ? 'Leg stump' : a <= LINE_EDGES.wide ? 'Outside leg' : 'Wide of leg';
}

/** Length by metres from the batter's stumps to where it pitched. Pace: under 2 Yorker, 2 to 6 Full, 6 to 8 Good, beyond Short.
 *  Spin (tracked pace under 90 km/h): under 3 Full, 3 to 5 Good, beyond Short. Bands are named constants in constants.ts. */
export const LENGTH_EDGES = LENGTH_PACE_M;
export type LengthZone = 'Yorker' | 'Full' | 'Good' | 'Short';
export const isSpin = (paceMs: number | null | undefined): boolean => paceMs != null && paceMs * 3.6 < SPIN_BELOW_KMH;
export function lengthZone(bounceY: number | null | undefined, paceMs?: number | null): LengthZone | null {
  if (bounceY == null) return null;
  const d = bounceY - STUMPS_Y_BATTER;
  if (isSpin(paceMs)) return d < LENGTH_SPIN_M.full ? 'Full' : d < LENGTH_SPIN_M.good ? 'Good' : 'Short';
  return d < LENGTH_PACE_M.yorker ? 'Yorker' : d < LENGTH_PACE_M.full ? 'Full' : d < LENGTH_PACE_M.good ? 'Good' : 'Short';
}

export function callFacts(call: Pick<BallCall, 'evidence'>) {
  const ev = call.evidence;
  return { pace: paceKmh(ev.track?.paceMs), line: lineLabel(ev.bounce?.x ?? ev.track?.atBatter?.x), length: lengthZone(ev.bounce?.y, ev.track?.paceMs) };
}

/** Shown with any pace figure. Pace is an estimate from the pitch calibration and the video tracking; it has not been checked against radar. */
export const PACE_ESTIMATE_NOTE = 'The estimate depends on video tracking and pitch calibration. Not validated against radar measurements.';

/**
 * The pace tile for the contest card. The contest fit measures speed at the FIRST DETECTION of the ball, not at release, so it is
 * named that way and is never presented as the release estimate. Below the existing call confidence threshold it is withheld.
 */
export function paceTile(call: Pick<BallCall, 'evidence' | 'confidence'>): { label: string; value: string } | null {
  const kmh = paceKmh(call.evidence.track?.paceMs);
  if (kmh == null || call.confidence < LOW_CONFIDENCE) return null;
  return { label: 'Estimated pace at first detection', value: `${kmh} km/h` };
}

/** The wording of the foot margin: "3 cm over" or "2 cm behind", null when not read. */
export function footLabel(marginM: number | null | undefined): string | null {
  if (marginM == null) return null;
  const cm = Math.round(Math.abs(marginM) * 100);
  return marginM < 0 ? `${cm} cm over` : `${cm} cm behind`;
}

// ── The tilted ground (shots, wagon wheel, batter's view of the field) ───────────────────────────────────────────
const TILT = { sin: 0.58, cos: 0.82, scale: 2.95, depth: 0.0022 } as const;
export type Pt = [number, number];
/** Ground metres (x off side to the right, y towards the bowler, z up) to the screen of a 400 wide drawing of height `vh`. */
export function groundCamera(vh: number) {
  const cx = 200, cy = vh * 0.54;
  return (x: number, y: number, z = 0): Pt => {
    const sy = -y; // the bowler is far away, so up the screen
    const f = 1 / (1 - TILT.depth * sy);
    return [cx + x * TILT.scale * f, cy + sy * TILT.scale * f * TILT.sin - z * TILT.scale * f * TILT.cos];
  };
}
export const toPoints = (pts: Pt[]) => pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
export const toPath = (pts: Pt[]) => (pts.length ? 'M' + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L ') : '');

/** The shot in the air: the real simulated flight, thinned to at most `max` points. */
export function shotPoints(call: Pick<BallCall, 'flight' | 'endedAt'>, max = 40): Array<{ x: number; y: number; z: number }> {
  const f = call.flight;
  if (!f) return [];
  const limit = call.endedAt ? call.endedAt.t : f.stop.t;
  const pts = f.points.filter((p) => p.t <= limit + 1e-6);
  const step = Math.max(1, Math.ceil(pts.length / max));
  const out = pts.filter((_, i) => i % step === 0);
  const last = pts[pts.length - 1];
  if (last && out[out.length - 1] !== last) out.push(last);
  return out;
}

// ── The DRS view: a broadcast camera behind the bowler's end, a little to one side and above ────────────────────────
const DRS = { f: 950, camH: 6, camZ: -8, camX: -1.0, hc: 205, tilt: (18 * Math.PI) / 180 };
const DRS_YAW = Math.atan(-DRS.camX / (22 - DRS.camZ));
/** Pitch frame for this view: x off side, h height, z metres from the bowler's stumps towards the batter. */
export function drsCamera() {
  const cT = Math.cos(DRS.tilt), sT = Math.sin(DRS.tilt), cP = Math.cos(DRS_YAW), sP = Math.sin(DRS_YAW);
  return (x: number, h: number, z: number): Pt => {
    const dz = z - DRS.camZ, dy = h - DRS.camH, xp = x - DRS.camX;
    const d1 = dz * cP + xp * sP, xr = xp * cP - dz * sP;
    const v = dy * cT + d1 * sT, dd = d1 * cT - dy * sT;
    return [170 + (DRS.f * xr) / dd, DRS.hc - (DRS.f * v) / dd];
  };
}
/** Ground frame y to the DRS z (metres from the bowler's stumps). */
export const drsZ = (y: number) => STUMPS_Y_BOWLER - y;
export const RELEASE = { z: 1.0, h: 2.15 } as const;

export type DrsTrack = {
  /** bat: the ball met the bat (a shot or a block); leave: it went past without touching it. Only for people on this ball's own batter motion. */
  mode: 'bowled' | 'lbw' | 'wide' | 'bat' | 'leave' | 'other';
  release: { x: number; h: number; z: number };
  bounce: { x: number; z: number } | null;
  impact: { x: number; h: number; z: number } | null;
  end: { x: number; h: number; z: number } | null;
  /** The part past the pad, drawn dashed */
  projected: { x: number; h: number; z: number } | null;
  /** Tracked pace, for the speed of the ball after the bounce */
  paceMs: number | null;
  /** LBW: where the ball met the pad along the pitch, and whether pose placed the pad */
  impactDistanceM: number | null;
  impactSource: 'pose' | 'crease' | null;
};

/** Where the ball went, from what was read. Heights in flight are drawn from a simple fall to the bounce, because the tracker only gives the bounce and the arrival. */
export function drsTrack(call: Pick<BallCall, 'outcome' | 'review' | 'evidence'>, own = false): DrsTrack | null {
  const b = call.evidence.bounce, at = call.evidence.track?.atBatter, pr = call.evidence.track?.projected, paceMs = call.evidence.track?.paceMs ?? null;
  const none = { paceMs, impactDistanceM: null, impactSource: null } as const;
  if (!b || !call.outcome) return null;
  const bounce = { x: b.x, z: drsZ(b.y) };
  const release = { x: b.x * 0.6, h: RELEASE.h, z: RELEASE.z };
  const stumpsZ = PITCH_LENGTH;
  if (call.outcome === 'lbw' && call.review) {
    const ev = call.evidence.impact, dist = ev?.distanceM ?? IMPACT_FALLBACK_M;
    const imp = { x: call.review.impact.x, h: ev?.heightM ?? at?.z ?? 0.5, z: stumpsZ - dist };
    const w = call.review.wicket;
    return { mode: 'lbw', release, bounce, impact: imp, end: null, projected: { x: w.x, h: w.z, z: stumpsZ }, paceMs, impactDistanceM: dist, impactSource: ev?.source ?? 'crease' };
  }
  if (call.outcome === 'bowled') return { mode: 'bowled', release, bounce, impact: null, end: { x: pr?.x ?? at?.x ?? b.x, h: Math.min(pr?.z ?? 0.45, STUMP_HEIGHT), z: stumpsZ }, projected: null, ...none };
  if (call.outcome === 'wide') return { mode: 'wide', release: { x: release.x, h: RELEASE.h, z: RELEASE.z }, bounce, impact: null, end: { x: at?.x ?? b.x, h: at?.z ?? 0.9, z: stumpsZ }, projected: null, ...none };
  // a played shot, a block or a leave, for the replay of this ball's own batter motion
  if (own && at && call.outcome !== 'no-ball') {
    const c = call.evidence.contact, played = c === 'bat' || c === 'edge';
    // the ball meets the bat a little in front of where the pad would be; a leave goes by at the same place without touching anything
    const dist = (call.evidence.impact?.distanceM ?? IMPACT_FALLBACK_M) + (played ? 0.35 : 0);
    return { mode: played ? 'bat' : 'leave', release, bounce, impact: { x: at.x, h: at.z, z: stumpsZ - dist }, end: null, projected: null, paceMs, impactDistanceM: dist, impactSource: 'crease' };
  }
  return null;
}

/** Samples along the delivery: a fall under gravity to the bounce, then a rise to the arrival. */
export function drsSamples(t: DrsTrack, n = 28): { pre: Array<{ x: number; h: number; z: number }>; post: Array<{ x: number; h: number; z: number }> } {
  if (!t.bounce) return { pre: [], post: [] };
  const pre = Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return { x: t.release.x + (t.bounce!.x - t.release.x) * u, h: t.release.h * Math.pow(1 - u, 1.9), z: t.release.z + (t.bounce!.z - t.release.z) * u }; });
  const target = t.impact ?? t.end;
  if (!target) return { pre, post: [] };
  const post = Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return { x: t.bounce!.x + (target.x - t.bounce!.x) * u, h: 0.55 * Math.sin(Math.PI * 0.8 * u) * (1 - 0.3 * u) + target.h * u * 0.9, z: t.bounce!.z + (target.z - t.bounce!.z) * u }; });
  return { pre, post };
}
