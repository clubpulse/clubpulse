// Pure. The Net Lab contest's outcome engine: one call per ball.
//
// Input: the tracked delivery, the bowler's front foot, what the batter did, the field and the format.
// Output: exactly one outcome (no-ball, wide, dot, 1, 2, 3, 4, 6, bowled, caught or LBW) with a one-line reason and a
// confidence. Extras combine with runs (no-ball + 4). Off a no-ball or a wide the batter cannot be bowled, caught or LBW.
// Anything not read by the tracker is reported as missing; this module never invents a number.

import * as C from './constants';
import { estimateImpact } from './impact';
import { flyOverGrass, horizontal, velocityFrom, type Flight, type FlightPoint } from './physics';
import type { BallCall, BallInput, Field, Fielder, Format, LbwReview, Outcome, ReviewVerdict, ShotExit } from './types';

export const DEFAULT_FORMAT: Format = {
  wideOffM: C.WIDE_OFF_M, wideLegM: C.WIDE_LEG_M, boundaryRadius: C.BOUNDARY_RADIUS, innerRing: C.INNER_RING_RADIUS,
  onFieldCall: C.DEFAULT_ON_FIELD_CALL, noBallPenalty: C.NO_BALL_PENALTY, widePenalty: C.WIDE_PENALTY,
};

/** 0.5 when the value is exactly on the line, rising to 1 as the margin grows past `sigma`. */
export const marginConfidence = (margin: number, sigma: number) => 0.5 + 0.5 * (1 - Math.exp(-Math.abs(margin) / sigma));
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const round = (v: number, d = 2) => Math.round(v * 10 ** d) / 10 ** d;

// ── Fielders ──────────────────────────────────────────────────────────────────────────────────────────────────────
const reactionOf = (f: Fielder) => (f.role === 'keeper' ? C.KEEPER_REACTION_S : C.FIELDER_REACTION_S);
/** How far a fielder can have moved by time t (reaction first, then running) */
const travelled = (f: Fielder, t: number) => C.FIELDER_SPEED * Math.max(0, t - reactionOf(f));

type Event =
  | { kind: 'caught'; fielder: Fielder; t: number; x: number; y: number; slack: number }
  | { kind: 'fielded'; fielder: Fielder; t: number; x: number; y: number; slack: number }
  | { kind: 'boundary'; t: number; x: number; y: number; full: boolean; margin: number }
  | { kind: 'stopped'; fielder: Fielder; t: number; x: number; y: number; slack: number };

function firstEvent(flight: Flight, field: Field, fmt: Format, allowCatch: boolean): Event {
  let landing: FlightPoint | null = null;
  for (const p of flight.points) {
    if (p.bounces === 0 && p.z <= 0.02 && p.t > 0 && !landing) landing = p;
    for (const f of field.fielders) {
      const d = horizontal(f, p);
      if (p.bounces === 0 && p.phase === 'air' && p.z >= C.CATCH_MIN_Z && p.z <= C.CATCH_MAX_Z) {
        const reach = C.CATCH_RADIUS + travelled(f, p.t);
        if (d <= reach) return allowCatch
          ? { kind: 'caught', fielder: f, t: p.t, x: p.x, y: p.y, slack: reach - d }
          : { kind: 'fielded', fielder: f, t: p.t, x: p.x, y: p.y, slack: reach - d };
      } else if (p.bounces > 0 || p.z < C.CATCH_MIN_Z) {
        const reach = C.PICKUP_RADIUS + travelled(f, p.t);
        if (d <= reach) return { kind: 'fielded', fielder: f, t: p.t, x: p.x, y: p.y, slack: reach - d };
      }
    }
    const away = Math.hypot(p.x, p.y);
    if (away >= fmt.boundaryRadius) return { kind: 'boundary', t: p.t, x: p.x, y: p.y, full: p.bounces === 0, margin: 0 };
  }
  // Nobody got there before it stopped: the nearest fielder walks to it
  const s = flight.stop;
  let best: { f: Fielder; t: number } | null = null;
  for (const f of field.fielders) {
    const need = Math.max(0, horizontal(f, s) - C.PICKUP_RADIUS);
    const t = Math.max(s.t, reactionOf(f) + need / C.FIELDER_SPEED);
    if (!best || t < best.t) best = { f, t };
  }
  return { kind: 'stopped', fielder: best!.f, t: best!.t, x: s.x, y: s.y, slack: 0 };
}

/** Runs the batters complete before the ball, thrown from where it was gathered, reaches the stumps. */
function runsBefore(gatherT: number, gx: number, gy: number): { runs: number; margin: number } {
  const toEnd = Math.min(Math.hypot(gx, gy - C.STUMPS_Y_BATTER), Math.hypot(gx, gy - C.STUMPS_Y_BOWLER));
  const arrives = gatherT + C.RELEASE_S + toEnd / C.THROW_SPEED;
  const done = (n: number) => C.BATTER_START_S + (n * C.RUN_LENGTH) / C.BATTER_RUN_SPEED + (n - 1) * C.BATTER_TURN_S;
  let runs = 0;
  while (runs < C.MAX_RUNS_RUN && done(runs + 1) <= arrives) runs += 1;
  // How close the deciding run was
  const decider = runs < C.MAX_RUNS_RUN ? done(runs + 1) : done(runs);
  return { runs, margin: Math.abs(arrives - decider) };
}

type ShotResult = {
  kind: 'caught' | 'six' | 'four' | 'runs' | 'dot'; runs: number; reason: string; confidence: number; flight: Flight; endedAt: BallCall['endedAt'];
};

export function flyShot(exit: ShotExit, startX: number): Flight {
  const z0 = exit.contactHeight ?? C.DEFAULT_CONTACT_HEIGHT;
  return flyOverGrass({ x: startX, y: C.POPPING_CREASE_Y_BATTER - 0.2, z: z0 }, velocityFrom(exit.speed, exit.dirDeg, exit.launchDeg));
}

export function playShot(exit: ShotExit, startX: number, field: Field, fmt: Format, allowCatch: boolean, edged: boolean): ShotResult {
  const flight = flyShot(exit, startX);
  const ev = firstEvent(flight, field, fmt, allowCatch);
  const base = exit.confidence;
  const defended = exit.speed < C.DEFENDED_SPEED;

  if (ev.kind === 'caught') {
    const who = ev.fielder.role === 'keeper' ? 'the keeper' : ev.fielder.role === 'bowler' ? 'the bowler' : (ev.fielder.label ?? 'a fielder');
    return {
      kind: 'caught', runs: 0, flight,
      reason: edged ? `Edged and taken by ${who}.` : `In the air and taken by ${who}.`,
      confidence: clamp01(base * marginConfidence(ev.slack, 0.5)),
      endedAt: { kind: 'caught', x: ev.x, y: ev.y, t: ev.t, fielderId: ev.fielder.id },
    };
  }
  if (ev.kind === 'boundary') {
    const six = ev.full;
    const fb = flight.firstBounce;
    const over = fb ? Math.hypot(fb.x, fb.y) - fmt.boundaryRadius : 0;
    return {
      kind: six ? 'six' : 'four', runs: six ? 6 : 4, flight,
      reason: six ? 'Over the rope on the full.' : 'Along the ground to the rope.',
      confidence: clamp01(base * (six ? marginConfidence(over, 3) : 0.95)),
      endedAt: { kind: 'boundary', x: ev.x, y: ev.y, t: ev.t },
    };
  }
  // Gathered by a fielder
  if (defended) {
    return {
      kind: 'dot', runs: 0, flight, reason: 'Defended, it dies in front of the bat.', confidence: base,
      endedAt: { kind: ev.kind, x: ev.x, y: ev.y, t: ev.t, fielderId: ev.fielder.id },
    };
  }
  const { runs, margin } = runsBefore(ev.t, ev.x, ev.y);
  const dist = Math.round(Math.hypot(ev.x, ev.y));
  return {
    kind: runs === 0 ? 'dot' : 'runs', runs, flight,
    reason: runs === 0
      ? `Stopped ${dist} m from the middle, too quick to run.`
      : `${runs === 1 ? 'A single' : `${runs} runs`}: gathered ${dist} m out, the throw is too slow.`,
    confidence: clamp01(base * marginConfidence(margin, 0.4)),
    endedAt: { kind: ev.kind, x: ev.x, y: ev.y, t: ev.t, fielderId: ev.fielder.id },
  };
}

// ── LBW (three steps, with umpire's call) ─────────────────────────────────────────────────────────────────────────
const H = C.STUMP_HALF_WIDTH, R = C.BALL_RADIUS;

export function reviewLbw(bounceX: number, impact: { x: number; z: number }, projected: { x: number; z: number }, shotOffered: boolean, onField: 'out' | 'not-out'): LbwReview {
  const pitchZone = bounceX < -H ? 'outside-leg' : bounceX > H ? 'outside-off' : 'in-line';
  const pitching: LbwReview['pitching'] = { zone: pitchZone, x: bounceX, verdict: pitchZone === 'outside-leg' ? 'not-out' : 'out' };

  const impactZone = impact.x < -H ? 'outside-leg' : impact.x > H ? 'outside-off' : 'in-line';
  let impactVerdict: ReviewVerdict = 'out';
  if (impactZone === 'outside-leg') impactVerdict = impact.x >= -H - R ? 'umpires-call' : 'not-out';
  else if (impactZone === 'outside-off') {
    if (shotOffered) impactVerdict = impact.x <= H + R ? 'umpires-call' : 'not-out';
    else impactVerdict = 'out';
  }
  const impactStep: LbwReview['impact'] = { zone: impactZone, x: impact.x, verdict: impactVerdict, shotOffered };

  const dx = Math.abs(projected.x), over = projected.z - C.STUMP_HEIGHT;
  let wicketVerdict: ReviewVerdict;
  if (dx <= H && over <= 0) wicketVerdict = 'out';
  else if (dx <= H + R && over <= R) wicketVerdict = 'umpires-call';
  else wicketVerdict = 'not-out';
  const wicket: LbwReview['wicket'] = { verdict: wicketVerdict, x: projected.x, z: projected.z };

  const steps = [pitching.verdict, impactStep.verdict, wicket.verdict];
  const umpiresCall = steps.includes('umpires-call') && !steps.includes('not-out');
  const final: 'out' | 'not-out' = steps.includes('not-out') ? 'not-out' : umpiresCall ? onField : 'out';
  return { pitching, impact: impactStep, wicket, final, umpiresCall };
}

// ── The call ──────────────────────────────────────────────────────────────────────────────────────────────────────
const label = (o: Outcome) => o;

function empty(missing: string[]): BallCall {
  return {
    outcome: null, missing, reason: `Not read yet: ${missing.join(', ')}.`, confidence: 0, needsConfirmation: true,
    extras: { noBall: false, wide: false }, runsOffBat: 0, totalRuns: 0, wicket: null, review: null, flight: null, endedAt: null,
    evidence: { footMarginM: null, landingFrame: null, bounce: null },
  };
}

export function decide(input: BallInput, field: Field, format: Partial<Format> = {}): BallCall {
  const fmt: Format = { ...DEFAULT_FORMAT, ...format };
  const { delivery, foot, shot } = input;
  const missing: string[] = [];
  if (!delivery) missing.push('the delivery');
  if (!foot) missing.push('the front foot');
  if (!shot) missing.push('what the batter did');
  if (shot && (shot.contact === 'bat' || shot.contact === 'edge') && !shot.exit) missing.push('the shot speed and direction');
  if (shot && shot.contact === 'pad' && !shot.impact) missing.push('where it hit the pad');
  if (missing.length || !delivery || !foot || !shot) return empty(missing);

  const evidence: BallCall['evidence'] = {
    footMarginM: null, landingFrame: foot.frame ?? null, bounce: delivery.bounce,
    track: { paceMs: delivery.paceMs, atBatter: delivery.atBatter, projected: delivery.projected }, contact: shot.contact,
  };
  const footMargin = foot.rearEdgeY - C.POPPING_CREASE_Y_BOWLER;
  evidence.footMarginM = round(footMargin, 3);
  const noBall = footMargin < 0;
  const base: BallCall = {
    outcome: null, missing: [], reason: '', confidence: 0, needsConfirmation: false,
    extras: { noBall, wide: false }, runsOffBat: 0, totalRuns: 0, wicket: null, review: null, flight: null, endedAt: null, evidence,
  };
  const finish = (call: BallCall): BallCall => {
    call.confidence = round(clamp01(call.confidence), 3);
    call.needsConfirmation = call.confidence < C.LOW_CONFIDENCE;
    const penalty = (call.extras.noBall ? fmt.noBallPenalty : 0) + (call.extras.wide ? fmt.widePenalty : 0);
    call.totalRuns = penalty + call.runsOffBat;
    return call;
  };

  const batHit = shot.contact === 'bat' || shot.contact === 'edge';
  const hitsStumps = delivery.projected != null && Math.abs(delivery.projected.x) <= H && delivery.projected.z <= C.STUMP_HEIGHT;

  // 1. Front foot
  const footConf = foot.confidence * marginConfidence(footMargin, 0.04);
  if (noBall) {
    const call = { ...base, outcome: 'no-ball' as Outcome, confidence: footConf };
    if (batHit && shot.exit) {
      // Runs off the bat count; nobody can be caught out
      const r = playShot(shot.exit, delivery.atBatter?.x ?? 0, field, fmt, false, shot.contact === 'edge');
      call.runsOffBat = r.runs; call.flight = r.flight; call.endedAt = r.endedAt;
      call.confidence = Math.min(footConf, r.confidence);
      call.reason = r.runs > 0 ? `Front foot over the line: no-ball, and ${r.runs} off the bat.` : 'Front foot over the line: no-ball.';
    } else {
      call.reason = hitsStumps && shot.contact === 'none'
        ? 'Front foot over the line: no-ball. It would have hit the stumps, but it cannot be a wicket.'
        : 'Front foot over the line: no-ball.';
    }
    return finish(call);
  }

  // 2. Wide: no shot, and past the guideline
  const x = delivery.atBatter?.x ?? null;
  if (!shot.offered && shot.contact === 'none' && x != null) {
    const off = x > fmt.wideOffM, leg = x < -fmt.wideLegM;
    if (off || leg) {
      const edge = off ? fmt.wideOffM : fmt.wideLegM;
      return finish({
        ...base, outcome: 'wide', extras: { noBall: false, wide: true },
        reason: off ? 'Passed outside the off-side guideline with no shot.' : 'Passed down the leg side beyond the guideline with no shot.',
        confidence: delivery.confidence * marginConfidence(Math.abs(x) - edge, 0.12),
      });
    }
  }

  // 3. Legal ball
  if (shot.contact === 'none') {
    if (hitsStumps && delivery.projected) {
      const edge = H - Math.abs(delivery.projected.x);
      let confidence = delivery.confidence * marginConfidence(edge, 0.04);
      if (input.stumpsDisturbed === true) confidence = Math.max(confidence, 0.92);
      else if (input.stumpsDisturbed === false) confidence *= 0.5;
      return finish({ ...base, outcome: 'bowled', wicket: 'bowled', reason: input.stumpsDisturbed === true ? 'Through the gate, the stumps are hit.' : 'The tracked path hits the stumps.', confidence });
    }
    const near = delivery.projected ? Math.abs(Math.abs(delivery.projected.x) - H) : 1;
    return finish({
      ...base, outcome: 'dot', reason: shot.offered ? 'Beaten, it misses the stumps.' : 'Left alone, it misses the stumps.',
      confidence: delivery.confidence * (delivery.projected ? marginConfidence(near, 0.04) : 0.6),
    });
  }

  if (shot.contact === 'pad') {
    if (!delivery.bounce || !delivery.projected || !shot.impact) return empty(['the pitching point or the projected path']);
    const review = reviewLbw(delivery.bounce.x, shot.impact, delivery.projected, shot.offered, fmt.onFieldCall);
    const imp = estimateImpact(input.batter, shot.impact.z);
    evidence.impact = { distanceM: imp.distanceM, heightM: round(imp.heightM, 3), source: imp.source };
    const confidence = Math.min(delivery.confidence, shot.impact.confidence) * imp.factor;
    if (review.final === 'out') {
      return finish({ ...base, outcome: 'lbw', wicket: 'lbw', review, confidence: review.umpiresCall ? Math.min(confidence, 0.58) : confidence,
        reason: review.umpiresCall ? "Umpire's call on the review, stays out." : 'Pitched in line, hit in line, and going on to hit the stumps.' });
    }
    const why = review.pitching.verdict === 'not-out' ? 'Pitched outside leg.'
      : review.impact.verdict === 'not-out' ? (review.impact.zone === 'outside-leg' ? 'Hit outside leg.' : 'Hit outside off with a shot offered.')
      : review.wicket.verdict === 'not-out' ? 'Missing the stumps.' : "Umpire's call, stays not out.";
    return finish({ ...base, outcome: 'dot', review, confidence: review.umpiresCall ? Math.min(confidence, 0.58) : confidence, reason: `Hit the pad, not out. ${why}` });
  }

  // Bat or edge
  const exit = shot.exit!;
  const r = playShot(exit, delivery.atBatter?.x ?? 0, field, fmt, true, shot.contact === 'edge');
  const outcome: Outcome = r.kind === 'caught' ? 'caught' : r.kind === 'six' ? '6' : r.kind === 'four' ? '4' : r.kind === 'dot' ? 'dot' : (String(r.runs) as Outcome);
  return finish({
    ...base, outcome: label(outcome), wicket: r.kind === 'caught' ? 'caught' : null, runsOffBat: r.kind === 'caught' ? 0 : r.runs,
    reason: r.reason, confidence: Math.min(r.confidence, delivery.confidence), flight: r.flight, endedAt: r.endedAt,
  });
}
