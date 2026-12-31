/**
 * Batting phases timed from the bowler, not guessed from the batter's hands.
 * Stance starts when the bowler starts the run-up. Bat-lift starts when the bowler jumps.
 * A phase that cannot be read is left out.
 */
import { centre, type Track } from '@/lib/analysis/player-track';

export type BowlerCue = { t: number; cx: number; cy: number; bottom: number; h: number };

/** The other person who moves most: the bowler running in. A still bystander is not used. */
export function pickBowlerTrack(tracks: Track[], batterId: number): Track | null {
  let best: { track: Track; travel: number } | null = null;
  for (const track of tracks) {
    if (track.id === batterId) continue;
    const seen = track.points.filter((p) => p.seen);
    if (seen.length < 4) continue;
    let travel = 0;
    for (let i = 1; i < seen.length; i++) {
      const a = centre(seen[i - 1].box), b = centre(seen[i].box);
      travel += Math.hypot(b.x - a.x, b.y - a.y);
    }
    if (!best || travel > best.travel) best = { track, travel };
  }
  if (!best) return null;
  const height = best.track.points.filter((p) => p.seen).map((p) => p.box.h).sort((a, b) => a - b);
  const mid = height[Math.floor(height.length / 2)] ?? 1;
  // A person who barely moves is a bystander, not a bowler in a run-up.
  if (best.travel < mid * 0.8) return null;
  return best.track;
}

export function cuesFromTrack(track: Track): BowlerCue[] {
  return track.points.filter((p) => p.seen && p.box.h > 0).map((p) => ({
    t: p.t,
    cx: p.box.x + p.box.w / 2,
    cy: p.box.y + p.box.h / 2,
    bottom: p.box.y + p.box.h,
    h: p.box.h,
  }));
}

function speedAt(cues: BowlerCue[], i: number): number {
  if (i < 1) return 0;
  const dt = cues[i].t - cues[i - 1].t;
  if (!(dt > 0)) return 0;
  return Math.hypot(cues[i].cx - cues[i - 1].cx, cues[i].cy - cues[i - 1].cy) / Math.max(cues[i].h, 1) / dt;
}

/** First moment the bowler is running in, before contact. Null when the run-up cannot be seen. */
export function runUpStart(cues: BowlerCue[], contactTime: number): number | null {
  const before = cues.filter((c) => c.t <= contactTime);
  if (before.length < 4) return null;
  const speeds = before.map((_, i) => speedAt(before, i));
  const peak = Math.max(0, ...speeds);
  if (peak < 0.35) return null;
  const start = speeds.findIndex((v, i) => i > 0 && v >= Math.max(0.35, peak * 0.4));
  return start > 0 ? before[start].t : null;
}

/**
 * The jump into the delivery stride: the bowler's feet leave the ground, so the bottom of the box rises.
 * Looked for after the run-up has started and before contact.
 */
export function bowlerJump(cues: BowlerCue[], contactTime: number, runUpAt: number | null): number | null {
  const from = runUpAt ?? 0;
  const before = cues.filter((c) => c.t >= from && c.t <= contactTime);
  if (before.length < 4) return null;
  const bottoms = before.map((c) => c.bottom);
  const ground = [...bottoms].sort((a, b) => a - b)[Math.floor(bottoms.length * 0.75)] ?? bottoms[0];
  const liftNeed = Math.max(6, (before[0]?.h ?? 40) * 0.06);
  for (let i = 1; i < before.length; i++) {
    if (ground - before[i].bottom >= liftNeed && before[i].bottom < before[i - 1].bottom) return before[i].t;
  }
  return null;
}

export function bowlerBattingPhases(cues: BowlerCue[], contactTime: number): { stance: number | null; lift: number | null } {
  const stance = runUpStart(cues, contactTime);
  const lift = bowlerJump(cues, contactTime, stance);
  return { stance, lift };
}
