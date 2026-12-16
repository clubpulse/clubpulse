// Throw, Catch and Ground fielding analysis. Pure functions over pose frames (MediaPipe landmarks, normalised), the
// same input the batting and bowling analysis reads. Each type reads four measures at one key moment (release, catch,
// pick-up), scores each 0-100 with the shared scoring curve, and returns one score the Academy lesson reads.
// The ranges are first-pass coaching ranges, in pixel space from one camera. They are a starting point to be tuned
// against coach-marked clips; the Academy pass mark (70) is applied by the lesson, not here.
import { L, MIN_FRAMES, angleAt, scoreFor, wholeBodyVisible, type Landmark } from '@/lib/analysis/pose-metrics';

export type FieldingType = 'throw' | 'catch' | 'ground_fielding';
export const FIELDING_TYPES: FieldingType[] = ['throw', 'catch', 'ground_fielding'];
export const FIELDING_LABELS: Record<FieldingType, string> = { throw: 'Throw', catch: 'Catch', ground_fielding: 'Ground fielding' };
export const isFieldingType = (v: unknown): v is FieldingType => typeof v === 'string' && (FIELDING_TYPES as string[]).includes(v);

export type FieldingMetric = {
  key: string; label: string; value: number | null; unit: string; ideal: [number, number];
  score: number | null; fault: string; tip: string;
};
export type FieldingProblem = 'no-body' | 'no-action';
export const FIELDING_PROBLEMS: Record<FieldingProblem, string> = {
  'no-body': 'We could not see your whole body. Film again with your head and feet both in the frame.',
  'no-action': 'We could not find the moment. Film the whole action, from the start to the finish, with nobody else in the frame.',
};
export type FieldingOutcome =
  | { ok: true; type: FieldingType; score: number; metrics: FieldingMetric[]; topFault: { label: string; tip: string } | null; keyFrame: number }
  | { ok: false; type: FieldingType; problem: FieldingProblem; message: string };

type Def = { key: string; label: string; unit: string; ideal: [number, number]; best: number; tolerance: number; fault: string; tip: string };

const DEFS: Record<FieldingType, Def[]> = {
  throw: [
    { key: 'elbow-height', label: 'Elbow up', unit: 'x trunk', ideal: [-0.15, 0.6], best: 0.15, tolerance: 0.6,
      fault: 'Your elbow is low at release.', tip: 'Lead with the elbow. Keep it at or above the shoulder line, so the arm throws over the top.' },
    { key: 'arm-extension', label: 'Arm reaching out', unit: 'degrees', ideal: [150, 180], best: 168, tolerance: 60,
      fault: 'Your arm is still bent at release.', tip: 'Reach out and up at release, so the ball leaves from the highest point you can.' },
    { key: 'step', label: 'Step to the target', unit: 'x leg', ideal: [0.5, 1.2], best: 0.8, tolerance: 0.6,
      fault: 'You are not stepping towards the target.', tip: 'Take a long step towards the target as you throw, so your body weight goes with the ball.' },
    { key: 'follow-through', label: 'Follow through', unit: 'x trunk', ideal: [0.6, 1.6], best: 1.1, tolerance: 0.8,
      fault: 'Your throwing arm stops short.', tip: 'Let the throwing hand finish down across your body, pointing at the target then past your front hip.' },
  ],
  catch: [
    { key: 'hands-together', label: 'Hands together', unit: 'x shoulders', ideal: [0, 0.5], best: 0.15, tolerance: 0.8,
      fault: 'Your hands are apart at the catch.', tip: 'Make a cup with both hands, fingers up for a high ball and fingers down for a low one, and let the ball come into them.' },
    { key: 'arms-out', label: 'Arms out in front', unit: 'degrees', ideal: [110, 170], best: 145, tolerance: 60,
      fault: 'You are catching too close to your body, or reaching straight.', tip: 'Reach out to meet the ball with soft, slightly bent arms.' },
    { key: 'give', label: 'Give with the ball', unit: 'share', ideal: [0.1, 0.6], best: 0.3, tolerance: 0.4,
      fault: 'Your hands do not give with the ball.', tip: 'Bring the hands in towards your chest as the ball arrives. It stops the ball bouncing out.' },
    { key: 'head-still', label: 'Head still', unit: 'x trunk', ideal: [0, 0.08], best: 0.02, tolerance: 0.15,
      fault: 'Your head moves as the ball arrives.', tip: 'Keep your head still and your eyes on the ball into your hands.' },
  ],
  ground_fielding: [
    { key: 'low-hips', label: 'Get low', unit: 'x leg', ideal: [0.25, 0.7], best: 0.45, tolerance: 0.4,
      fault: 'Your hips stay high.', tip: 'Drop your hips so your hands can reach the ground without bending your back.' },
    { key: 'knee-bend', label: 'Knee bend', unit: 'degrees', ideal: [70, 130], best: 100, tolerance: 50,
      fault: 'Your knee bend is off.', tip: 'Bend the front knee to about a right angle and keep your heels down.' },
    { key: 'head-over-ball', label: 'Head over the ball', unit: 'x trunk', ideal: [0, 0.6], best: 0.2, tolerance: 0.8,
      fault: 'Your head is not over the ball.', tip: 'Get your head down behind your hands and watch the ball into them.' },
    { key: 'hands-in-front', label: 'Hands in front', unit: 'x trunk', ideal: [0, 0.8], best: 0.3, tolerance: 0.6,
      fault: 'Your hands are behind your front knee.', tip: 'Pick the ball up out in front of you, not beside or behind your front foot.' },
  ],
};

export const FIELDING_METRIC_KEYS = (t: FieldingType) => DEFS[t].map((d) => d.key);

type P = { x: number; y: number };
const px = (lm: Landmark[], i: number, w: number, h: number): P => ({ x: lm[i].x * w, y: lm[i].y * h });
const seen = (lm: Landmark[], ...ids: number[]) => ids.every((i) => (lm[i]?.visibility ?? 0) >= 0.5);
const mid = (a: P, b: P): P => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);

function trunk(lm: Landmark[], w: number, h: number): number {
  return dist(mid(px(lm, L.lShoulder, w, h), px(lm, L.rShoulder, w, h)), mid(px(lm, L.lHip, w, h), px(lm, L.rHip, w, h)));
}
function legLength(lm: Landmark[], w: number, h: number): number {
  const hip = mid(px(lm, L.lHip, w, h), px(lm, L.rHip, w, h)); const ankle = mid(px(lm, L.lAnkle, w, h), px(lm, L.rAnkle, w, h));
  return dist(hip, ankle);
}

function finish(type: FieldingType, raw: Record<string, number | null>, keyFrame: number): FieldingOutcome {
  const metrics: FieldingMetric[] = DEFS[type].map((d) => {
    const value = raw[d.key] ?? null;
    return { key: d.key, label: d.label, value: value == null ? null : Math.round(value * 100) / 100, unit: d.unit, ideal: d.ideal,
      score: value == null ? null : scoreFor(value, d.ideal, d.tolerance, d.best), fault: d.fault, tip: d.tip };
  });
  const scored = metrics.filter((m) => m.score != null);
  if (scored.length < 3) return { ok: false, type, problem: 'no-action', message: FIELDING_PROBLEMS['no-action'] };
  const score = Math.round(scored.reduce((s, m) => s + (m.score as number), 0) / scored.length);
  const worst = [...scored].sort((a, b) => (a.score as number) - (b.score as number))[0];
  return { ok: true, type, score, metrics, topFault: (worst.score as number) < 85 ? { label: worst.fault, tip: worst.tip } : null, keyFrame };
}

const SAMPLE_FPS = 15;
const afterFrames = (times: number[] | undefined, at: number, seconds: number, n: number) => {
  if (times && times.length === n) { let j = at; while (j < n - 1 && times[j] - times[at] < seconds) j += 1; return j; }
  return Math.min(n - 1, at + Math.round(seconds * SAMPLE_FPS));
};

export function analyseFielding(type: FieldingType, input: Landmark[][], w: number, h: number, times?: number[]): FieldingOutcome {
  const frames = input;
  const good = frames.filter((f) => wholeBodyVisible(f));
  if (good.length < MIN_FRAMES) return { ok: false, type, problem: 'no-body', message: FIELDING_PROBLEMS['no-body'] };
  if (type === 'throw') return throwing(frames, w, h, times);
  if (type === 'catch') return catching(frames, w, h, times);
  return ground(frames, w, h);
}

function throwing(frames: Landmark[][], w: number, h: number, times?: number[]): FieldingOutcome {
  const n = frames.length;
  const speeds = (wrist: number) => frames.map((f, i) => (i > 0 && seen(f, wrist) && seen(frames[i - 1], wrist) ? dist(px(f, wrist, w, h), px(frames[i - 1], wrist, w, h)) : 0));
  const sl = speeds(L.lWrist), sr = speeds(L.rWrist);
  const peak = (s: number[]) => s.reduce((b, v, i) => (v > s[b] ? i : b), 0);
  const li = peak(sl), ri = peak(sr);
  const left = sl[li] > sr[ri];
  const r = left ? li : ri;
  const wr = left ? L.lWrist : L.rWrist, el = left ? L.lElbow : L.rElbow, sh = left ? L.lShoulder : L.rShoulder;
  const f = frames[r];
  const t = trunk(f, w, h);
  if (!t || !seen(f, wr, el, sh, L.lHip, L.rHip) || Math.max(sl[li], sr[ri]) < 0.12 * t) return { ok: false, type: 'throw', problem: 'no-action', message: FIELDING_PROBLEMS['no-action'] };
  const dir = Math.sign(px(f, wr, w, h).x - px(frames[Math.max(0, r - 1)], wr, w, h).x) || 1;
  const raw: Record<string, number | null> = {};
  raw['elbow-height'] = (px(f, sh, w, h).y - px(f, el, w, h).y) / t;
  raw['arm-extension'] = angleAt(px(f, sh, w, h), px(f, el, w, h), px(f, wr, w, h));
  if (seen(f, L.lAnkle, L.rAnkle)) {
    const la = px(f, L.lAnkle, w, h), ra = px(f, L.rAnkle, w, h);
    raw['step'] = Math.abs((la.x - ra.x) * dir > 0 ? la.x - ra.x : ra.x - la.x) / (legLength(f, w, h) || 1);
  }
  const end = afterFrames(times, r, 0.25, n);
  if (end > r && seen(frames[end], wr, sh)) raw['follow-through'] = (px(frames[end], wr, w, h).y - px(frames[end], sh, w, h).y) / t;
  return finish('throw', raw, r);
}

function catching(frames: Landmark[][], w: number, h: number, times?: number[]): FieldingOutcome {
  const n = frames.length;
  const lo = Math.floor(n * 0.2), hi = Math.floor(n * 0.9);
  let c = -1, best = Infinity;
  for (let i = lo; i < hi; i++) {
    const f = frames[i];
    if (!seen(f, L.lWrist, L.rWrist)) continue;
    const gap = dist(px(f, L.lWrist, w, h), px(f, L.rWrist, w, h));
    if (gap < best) { best = gap; c = i; }
  }
  if (c < 0) return { ok: false, type: 'catch', problem: 'no-action', message: FIELDING_PROBLEMS['no-action'] };
  const f = frames[c];
  const t = trunk(f, w, h);
  const shoulders = dist(px(f, L.lShoulder, w, h), px(f, L.rShoulder, w, h)) || t * 0.6;
  if (!t) return { ok: false, type: 'catch', problem: 'no-action', message: FIELDING_PROBLEMS['no-action'] };
  const raw: Record<string, number | null> = {};
  raw['hands-together'] = best / shoulders;
  const angs: number[] = [];
  if (seen(f, L.lShoulder, L.lElbow, L.lWrist)) angs.push(angleAt(px(f, L.lShoulder, w, h), px(f, L.lElbow, w, h), px(f, L.lWrist, w, h)));
  if (seen(f, L.rShoulder, L.rElbow, L.rWrist)) angs.push(angleAt(px(f, L.rShoulder, w, h), px(f, L.rElbow, w, h), px(f, L.rWrist, w, h)));
  raw['arms-out'] = angs.length ? angs.reduce((a, b) => a + b, 0) / angs.length : null;
  const reach = (fr: Landmark[]) => dist(mid(px(fr, L.lWrist, w, h), px(fr, L.rWrist, w, h)), mid(px(fr, L.lShoulder, w, h), px(fr, L.rShoulder, w, h)));
  const end = afterFrames(times, c, 0.3, n);
  if (end > c && seen(frames[end], L.lWrist, L.rWrist, L.lShoulder, L.rShoulder)) { const d0 = reach(f); raw['give'] = d0 ? (d0 - reach(frames[end])) / d0 : null; }
  const win = frames.slice(Math.max(0, c - 8), c + 1).filter((x) => seen(x, L.nose));
  if (win.length >= 4) {
    const xs = win.map((x) => x[L.nose].x * w), ys = win.map((x) => x[L.nose].y * h);
    const sd = (a: number[]) => { const m = a.reduce((s, v) => s + v, 0) / a.length; return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length); };
    raw['head-still'] = Math.hypot(sd(xs), sd(ys)) / t;
  }
  return finish('catch', raw, c);
}

function ground(frames: Landmark[][], w: number, h: number): FieldingOutcome {
  const n = frames.length;
  let p = -1, low = -Infinity;
  for (let i = 0; i < n; i++) {
    const f = frames[i];
    if (!seen(f, L.lWrist, L.rWrist, L.lHip, L.rHip)) continue;
    const wy = (px(f, L.lWrist, w, h).y + px(f, L.rWrist, w, h).y) / 2;
    if (wy > low) { low = wy; p = i; }
  }
  const start = frames.slice(0, Math.max(3, Math.floor(n * 0.2))).find((f) => wholeBodyVisible(f));
  if (p < 0 || !start) return { ok: false, type: 'ground_fielding', problem: 'no-action', message: FIELDING_PROBLEMS['no-action'] };
  const f = frames[p];
  const t = trunk(start, w, h), leg = legLength(start, w, h);
  if (!t || !leg) return { ok: false, type: 'ground_fielding', problem: 'no-action', message: FIELDING_PROBLEMS['no-action'] };
  const hipY = (fr: Landmark[]) => (px(fr, L.lHip, w, h).y + px(fr, L.rHip, w, h).y) / 2;
  const raw: Record<string, number | null> = {};
  raw['low-hips'] = (hipY(f) - hipY(start)) / leg;
  const knees: number[] = [];
  if (seen(f, L.lHip, L.lKnee, L.lAnkle)) knees.push(angleAt(px(f, L.lHip, w, h), px(f, L.lKnee, w, h), px(f, L.lAnkle, w, h)));
  if (seen(f, L.rHip, L.rKnee, L.rAnkle)) knees.push(angleAt(px(f, L.rHip, w, h), px(f, L.rKnee, w, h), px(f, L.rAnkle, w, h)));
  raw['knee-bend'] = knees.length ? Math.min(...knees) : null;
  const hands = mid(px(f, L.lWrist, w, h), px(f, L.rWrist, w, h));
  if (seen(f, L.nose)) raw['head-over-ball'] = Math.abs(px(f, L.nose, w, h).x - hands.x) / t;
  if (seen(f, L.nose, L.lKnee, L.rKnee)) {
    const dir = Math.sign(px(f, L.nose, w, h).x - mid(px(f, L.lHip, w, h), px(f, L.rHip, w, h)).x) || 1;
    const lk = px(f, L.lKnee, w, h), rk = px(f, L.rKnee, w, h);
    const front = (lk.x - rk.x) * dir > 0 ? lk : rk;
    raw['hands-in-front'] = Math.max(0, (hands.x - front.x) * dir) / t;
  }
  return finish('ground_fielding', raw, p);
}

// ── Camera-angle guides ─────────────────────────────────────────────────────────────────────────────────────────

export type FieldingGuide = { title: string; angle: string; distance: string; height: string; steps: string[]; whole: string };
export const FIELDING_GUIDES: Record<FieldingType, FieldingGuide> = {
  throw: {
    title: 'Film your throw', angle: 'Side-on, square to the throw', distance: 'About 8 metres away', height: 'Phone at hip height, held still',
    steps: ['Stand side-on to the camera, with the target to the left or right of the frame, not towards the camera.', 'Keep your whole body in the frame, head to feet, with room to follow through.', 'Film one throw, from the pick-up to the finish.'],
    whole: 'Head to feet in the frame, one person only.',
  },
  catch: {
    title: 'Film your catch', angle: 'Side-on, with the ball coming across the frame', distance: 'About 6 metres away', height: 'Phone at chest height, held still',
    steps: ['Stand side-on to the camera and let a partner throw from the side of the frame.', 'Keep your hands and head in the frame the whole time.', 'Film one catch, from the throw to the ball in your hands.'],
    whole: 'Head to feet in the frame, one person only.',
  },
  ground_fielding: {
    title: 'Film your ground fielding', angle: 'Side-on, with the ball rolling across the frame', distance: 'About 8 metres away', height: 'Phone at knee height, held still',
    steps: ['Stand side-on to the camera. A partner rolls the ball from the side of the frame.', 'Keep your whole body in the frame, including the ground in front of you.', 'Film one pick-up, from the ready position to the ball in your hand.'],
    whole: 'Head to feet in the frame, one person only.',
  },
};
