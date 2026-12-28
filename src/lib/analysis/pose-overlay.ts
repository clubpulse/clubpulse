/**
 * The simplified pose figure: a thick stick body, a small head, and labels only on the
 * joints that were actually scored. The video overlay and the results figure both use this
 * so they cannot drift apart.
 */
import {
  BAT_HANDLE, BAT_TOE, L, MIN_VISIBILITY, ON_TARGET, formatRange, formatValue,
  type Hand, type MetricResult, type Mode, type ShotType, type View,
} from '@/lib/analysis/pose-metrics';

export const OVERLAY_GOLD = '#C6FF1A';
export const OVERLAY_AMBER = '#f59e0b';
export const OVERLAY_RED = '#ef4444';
export const OVERLAY_BODY = 'rgba(244,242,236,0.92)';
export const OVERLAY_QUIET = 'rgba(244,242,236,0.38)';
export const OVERLAY_OUTLINE = '#0B0B0B';
/** Ink panel colours for the skeleton on its own panel: lead side in Cream, back side in a cool blue-grey. */
export const FIGURE_FRONT = '#F0E2BE';
export const FIGURE_BACK = '#7F8DB8';
export const FIGURE_INK = '#0A1024';

/** Joints the simplified figure is allowed to use. Face, fingers and feet stay off it. */
export const OVERLAY_JOINTS: readonly number[] = [
  L.nose,
  L.lShoulder, L.rShoulder, L.lElbow, L.rElbow, L.lWrist, L.rWrist,
  L.lHip, L.rHip, L.lKnee, L.rKnee, L.lAnkle, L.rAnkle,
];

/**
 * Bones of the simplified figure. The spine is the mid-shoulder to mid-hip line and is drawn
 * separately, because it is not a landmark pair.
 */
export const OVERLAY_BONES: readonly [number, number][] = [
  [L.lShoulder, L.rShoulder],
  [L.lShoulder, L.lHip],
  [L.rShoulder, L.rHip],
  [L.lHip, L.rHip],
  [L.lShoulder, L.lElbow],
  [L.lElbow, L.lWrist],
  [L.rShoulder, L.rElbow],
  [L.rElbow, L.rWrist],
  [L.lHip, L.lKnee],
  [L.lKnee, L.lAnkle],
  [L.rHip, L.rKnee],
  [L.rKnee, L.rAnkle],
];

const SMOOTH_JOINTS = new Set<number>(OVERLAY_JOINTS);

export function scoreTone(score: number): string {
  if (score >= ON_TARGET) return OVERLAY_GOLD;
  if (score >= 60) return OVERLAY_AMBER;
  return OVERLAY_RED;
}

export type OverlayPoint = { x: number; y: number; visibility?: number };

type Side = {
  frontShoulder: number; frontElbow: number; frontWrist: number;
  backShoulder: number; backElbow: number; backWrist: number;
  frontHip: number; frontKnee: number; frontAnkle: number;
  backHip: number; backKnee: number; backAnkle: number;
};

function sides(hand: Hand): Side {
  const right = hand === 'right';
  return right
    ? {
        frontShoulder: L.lShoulder, frontElbow: L.lElbow, frontWrist: L.lWrist,
        backShoulder: L.rShoulder, backElbow: L.rElbow, backWrist: L.rWrist,
        frontHip: L.lHip, frontKnee: L.lKnee, frontAnkle: L.lAnkle,
        backHip: L.rHip, backKnee: L.rKnee, backAnkle: L.rAnkle,
      }
    : {
        frontShoulder: L.rShoulder, frontElbow: L.rElbow, frontWrist: L.rWrist,
        backShoulder: L.lShoulder, backElbow: L.lElbow, backWrist: L.lWrist,
        frontHip: L.rHip, frontKnee: L.rKnee, frontAnkle: L.rAnkle,
        backHip: L.lHip, backKnee: L.lKnee, backAnkle: L.lAnkle,
      };
}

function sameBone(a: number, b: number, c: number, d: number) {
  return (a === c && b === d) || (a === d && b === c);
}

/** The non-scoring arm and the back leg are drawn lighter so the action reads first. */
export function boneIsQuiet(a: number, b: number, mode: Mode, hand: Hand): boolean {
  const s = sides(hand);
  const quiet = mode === 'bowling'
    ? [[s.frontShoulder, s.frontElbow], [s.frontElbow, s.frontWrist], [s.backHip, s.backKnee], [s.backKnee, s.backAnkle]]
    : [[s.backShoulder, s.backElbow], [s.backElbow, s.backWrist], [s.backHip, s.backKnee], [s.backKnee, s.backAnkle]];
  return quiet.some(([c, d]) => sameBone(a, b, c, d));
}

export type OverlayGuide =
  | { kind: 'vertical'; at: number }
  | { kind: 'plumb'; at: number; nose: number }
  | { kind: 'bat'; a: number; b: number }
  /** The bat read from the picture: its line from the handle (a) to the toe (b) and a protractor arc from vertical */
  | { kind: 'batAngle'; a: number; b: number };

export type OverlayHighlight = {
  key: string;
  colour: string;
  /** Pill text, taken from the scored value, not re-measured off one frame. */
  label: string;
  onTarget: boolean;
  /** Real bones, each a chain of landmark indices. Never a shoulder-to-wrist shortcut. */
  limbs: number[][];
  /** Joint that receives the coloured dot. Null for a head or bat cue. */
  joint: number | null;
  /** Angle arc through a, the joint, and c. */
  arc: [number, number, number] | null;
  /** Arc drawn from straight up at the shoulder toward the wrist, for arm height. */
  verticalArc: { shoulder: number; wrist: number } | null;
  guides: OverlayGuide[];
};

const STRENGTH: Record<string, string> = {
  armStraightness: 'Bowling elbow angle is wide through release',
  frontElbow: 'Front elbow is high',
  frontFootLine: 'Front foot lands under the hips',
  frontKnee: 'Front knee is braced',
  kneeFlex: 'Knees are nicely flexed',
  headStability: 'Head is steady',
  armHeight: 'Arm is up at release',
  headOverKnee: 'Head is over the front knee',
  headOverFront: 'Head is over the front foot',
  backElbow: 'Back elbow is in a good place',
  batSwingPlane: 'Bat comes through on a good line',
};

const WORK_ON: Record<string, string> = {
  armHeight: 'Arm height at release — keep it closer to vertical',
  headOverKnee: 'Head position — get the head over the front knee',
  headOverFront: 'Head position — get the head over the front foot',
  trunkTilt: 'Forward lean at release',
  armStraightness: 'Bowling elbow — keep the arm long through release',
  frontElbow: 'Front elbow — lead with it higher',
  backElbow: 'Back elbow — keep it up through the shot',
  frontKnee: 'Front knee — brace it as the front foot lands',
  kneeFlex: 'Knees — keep a little flex so you can move',
  headStability: 'Head — keep it steadier through the shot',
  batSwingPlane: 'Bat path — bring it through on the line of the shot',
};

export function strengthPhrase(metric: MetricResult): string {
  return STRENGTH[metric.key] ?? metric.label;
}

export function workOnPhrase(metric: MetricResult): string {
  return WORK_ON[metric.key] ?? metric.label;
}

/** The best counted measure, for the "Strength" line. Excused unique actions are left out. */
export function strongestMeasure(metrics: MetricResult[]): MetricResult | null {
  const counted = metrics.filter((metric) => !metric.excused);
  if (counted.length === 0) return null;
  return counted.reduce((best, metric) => (metric.score > best.score ? metric : best));
}

function shortLabel(metric: MetricResult, target: boolean): string {
  const name = metric.key === 'armStraightness' || metric.key === 'armHeight' ? 'Arm'
    : metric.key === 'frontKnee' || metric.key === 'kneeFlex' ? 'Knee'
      : metric.key === 'frontElbow' || metric.key === 'backElbow' ? 'Elbow'
        : metric.key === 'batSwingPlane' ? 'Bat'
          : metric.key === 'headOverKnee' || metric.key === 'headOverFront' || metric.key === 'headStability' ? 'Head'
            : metric.label;
  if (name === 'Head') return 'Head';
  if (target) {
    const range = formatRange(metric).replace(/° to /, '–').replace('°', '');
    return `${name} ${range}${metric.unit === '°' ? '°' : ''}`;
  }
  return `${name} ${formatValue(metric)}`;
}

function toHighlight(metric: MetricResult, hand: Hand, target: boolean): OverlayHighlight {
  const s = sides(hand);
  const colour = target ? OVERLAY_GOLD : scoreTone(metric.score);
  const base: OverlayHighlight = {
    key: metric.key,
    colour,
    label: shortLabel(metric, target),
    onTarget: metric.score >= ON_TARGET,
    limbs: [],
    joint: null,
    arc: null,
    verticalArc: null,
    guides: [],
  };
  switch (metric.key) {
    case 'armStraightness':
      return {
        ...base,
        limbs: [[s.backShoulder, s.backElbow, s.backWrist]],
        joint: s.backElbow,
        arc: [s.backShoulder, s.backElbow, s.backWrist],
      };
    case 'armHeight':
      // The coloured arm follows the real bones. The dashed line is the vertical the angle is measured against.
      return {
        ...base,
        limbs: [[s.backShoulder, s.backElbow, s.backWrist]],
        joint: s.backElbow,
        verticalArc: { shoulder: s.backShoulder, wrist: s.backWrist },
        guides: [{ kind: 'vertical', at: s.backShoulder }],
      };
    case 'frontKnee':
      return {
        ...base,
        limbs: [[s.frontHip, s.frontKnee, s.frontAnkle]],
        joint: s.frontKnee,
        arc: [s.frontHip, s.frontKnee, s.frontAnkle],
      };
    case 'kneeFlex':
      return {
        ...base,
        limbs: [[s.frontHip, s.frontKnee, s.frontAnkle]],
        joint: s.frontKnee,
        arc: [s.frontHip, s.frontKnee, s.frontAnkle],
      };
    case 'frontElbow':
      return {
        ...base,
        limbs: [[s.frontShoulder, s.frontElbow, s.frontWrist]],
        joint: s.frontElbow,
        arc: [s.frontShoulder, s.frontElbow, s.frontWrist],
      };
    case 'backElbow':
      return {
        ...base,
        limbs: [[s.backShoulder, s.backElbow, s.backWrist]],
        joint: s.backElbow,
        arc: [s.backShoulder, s.backElbow, s.backWrist],
      };
    case 'headOverKnee':
      return { ...base, guides: [{ kind: 'plumb', at: s.frontKnee, nose: L.nose }] };
    case 'headOverFront':
      return { ...base, guides: [{ kind: 'plumb', at: s.frontAnkle, nose: L.nose }] };
    case 'headStability':
      return base;
    case 'batSwingPlane':
      // Read from the bat itself: its own line and a protractor arc from vertical, not the wrist line
      if (metric.bat) return { ...base, joint: BAT_HANDLE, guides: [{ kind: 'batAngle', a: BAT_HANDLE, b: BAT_TOE }] };
      return { ...base, limbs: [[L.lWrist, L.rWrist]], guides: [{ kind: 'bat', a: L.lWrist, b: L.rWrist }] };
    default:
      return base;
  }
}

function take(metrics: MetricResult[], key: string): MetricResult | undefined {
  return metrics.find((metric) => metric.key === key);
}

/**
 * The one or two (bowling) or two or three (batting) measures worth painting on the figure.
 * Everything else stays in the detailed list.
 */
export function pickHighlights(
  metrics: MetricResult[], mode: Mode, hand: Hand, view: View, shot?: ShotType, target = false,
): OverlayHighlight[] {
  const chosen: MetricResult[] = [];
  const add = (metric: MetricResult | undefined) => { if (metric && metric.confidence !== 'low') chosen.push(metric); };
  if (mode === 'bowling') {
    if (view === 'front') add(take(metrics, 'armHeight'));
    else add(take(metrics, 'armStraightness'));
    add(take(metrics, 'frontKnee'));
  } else {
    const played = shot ?? 'drive';
    const head = take(metrics, 'headOverKnee') ?? take(metrics, 'headOverFront');
    if (played === 'pull') {
      add(take(metrics, 'kneeFlex'));
      add(take(metrics, 'backElbow'));
    } else if (played === 'cut') {
      add(take(metrics, 'frontElbow'));
      add(take(metrics, 'batSwingPlane'));
      add(head);
    } else if (played === 'sweep') {
      add(take(metrics, 'kneeFlex'));
      add(take(metrics, 'frontElbow'));
      add(head);
    } else {
      add(take(metrics, 'frontElbow'));
      add(take(metrics, 'kneeFlex'));
      add(head);
    }
  }
  // A bat angle read from the bat itself is always drawn: that is the measure the picture shows best
  const bat = mode === 'batting' ? take(metrics, 'batSwingPlane') : undefined;
  if (bat?.bat && !bat.excused && bat.confidence !== 'low' && !chosen.includes(bat)) chosen.unshift(bat);
  return chosen.slice(0, 3).map((metric) => toHighlight(metric, hand, target));
}

/** True for a few frames before the key moment and a short hold on it, so a label can be read. */
export function highlightsVisible(time: number, keyTime: number): boolean {
  return time >= keyTime - 0.25 && time <= keyTime + 0.1;
}

const GAUSS_SIGMA = 1.15;
const GAUSS_WEIGHTS = [-2, -1, 0, 1, 2].map((k) => Math.exp(-(k * k) / (2 * GAUSS_SIGMA * GAUSS_SIGMA)));

/**
 * Smooth one stored frame with a short look both ways, so the skeleton does not twitch and the
 * key frame does not lag behind the action. A point under the visibility line is left alone.
 */
export function smoothOverlayFrame<T extends OverlayPoint>(frames: T[][], index: number, times?: number[]): T[] {
  const current = frames[index];
  if (!current) return [];
  const filled = fillShortGaps(frames, index, times);
  return filled.map((point, joint) => {
    if (!SMOOTH_JOINTS.has(joint) || (point.visibility ?? 0) < MIN_VISIBILITY) return point;
    let sx = 0;
    let sy = 0;
    let sw = 0;
    for (let k = -2; k <= 2; k++) {
      const sample = k === 0 ? point : frames[index + k]?.[joint];
      if (!sample || (sample.visibility ?? 0) < MIN_VISIBILITY) continue;
      const weight = GAUSS_WEIGHTS[k + 2];
      sx += sample.x * weight;
      sy += sample.y * weight;
      sw += weight;
    }
    if (sw <= 0) return point;
    return { ...point, x: sx / sw, y: sy / sw };
  });
}

/** The longest a joint may be missing and still be bridged for display, in seconds. */
export const OVERLAY_MAX_GAP_S = 0.15;

/**
 * Display only. A body joint under the visibility line for a short gap (up to OVERLAY_MAX_GAP_S) that is visible on both
 * sides of it is placed on the straight line between those two sightings, so the limb stays drawn. Held joints (set to
 * 0.3 by the joint filter) are gaps like any other. The stored frames, metrics and scores are never changed.
 */
export function fillShortGaps<T extends OverlayPoint>(frames: T[][], index: number, times?: number[]): T[] {
  const current = frames[index];
  const dts: number[] = [];
  if (times && times.length === frames.length) for (let i = 1; i < times.length; i++) if (times[i] > times[i - 1]) dts.push(times[i] - times[i - 1]);
  dts.sort((a, b) => a - b);
  const step = dts.length ? dts[Math.floor(dts.length / 2)] : 1 / 30;
  const maxMissing = Math.max(1, Math.round(OVERLAY_MAX_GAP_S / step));
  const good = (i: number, joint: number) => (frames[i]?.[joint]?.visibility ?? 0) >= MIN_VISIBILITY;
  const timeAt = (i: number) => (times && times.length === frames.length ? times[i] : i * step);
  return current.map((point, joint) => {
    if (!SMOOTH_JOINTS.has(joint) || (point.visibility ?? 0) >= MIN_VISIBILITY) return point;
    let before = -1, after = -1;
    for (let k = 1; k <= maxMissing + 1; k++) if (good(index - k, joint)) { before = index - k; break; }
    for (let k = 1; k <= maxMissing + 1; k++) if (good(index + k, joint)) { after = index + k; break; }
    if (before < 0 || after < 0) return point;
    // The gap is what lies between the two sightings; it must be short in frames and in time
    if (after - before - 1 > maxMissing || timeAt(after) - timeAt(before) - step > OVERLAY_MAX_GAP_S + 1e-6) return point;
    const f = (timeAt(index) - timeAt(before)) / (timeAt(after) - timeAt(before));
    const a = frames[before][joint], b = frames[after][joint];
    return { ...point, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, visibility: Math.max(MIN_VISIBILITY, Math.min(a.visibility ?? 1, b.visibility ?? 1) * 0.9) };
  });
}

function seen(point: OverlayPoint | undefined): point is OverlayPoint {
  return !!point && (point.visibility ?? 0) >= MIN_VISIBILITY;
}

function stroke(ctx: CanvasRenderingContext2D, points: OverlayPoint[], colour: string, width: number) {
  if (points.length < 2 || points.some((point) => !seen(point))) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
}

function outlined(ctx: CanvasRenderingContext2D, points: OverlayPoint[], colour: string, width: number, outline: number) {
  stroke(ctx, points, OVERLAY_OUTLINE, width + outline);
  stroke(ctx, points, colour, width);
}

function playerBox(points: OverlayPoint[]) {
  const body = OVERLAY_JOINTS.map((index) => points[index]).filter(seen);
  if (body.length < 2) return { height: 0, top: 0, bottom: 0 };
  const ys = body.map((point) => point.y);
  const top = Math.min(...ys);
  const bottom = Math.max(...ys);
  return { height: Math.max(1, bottom - top), top, bottom };
}

function headCentre(points: OverlayPoint[], radius: number): OverlayPoint | null {
  const nose = points[L.nose];
  const left = points[L.lShoulder];
  const right = points[L.rShoulder];
  const shoulders = seen(left) && seen(right)
    ? { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2, visibility: 1 }
    : null;
  if (seen(nose) && shoulders) {
    const away = { x: nose.x - shoulders.x, y: nose.y - shoulders.y };
    const length = Math.hypot(away.x, away.y) || 1;
    const nudge = radius * 0.35;
    return { x: nose.x + (away.x / length) * nudge, y: nose.y + (away.y / length) * nudge, visibility: 1 };
  }
  if (seen(nose)) return { x: nose.x, y: nose.y - radius * 0.35, visibility: 1 };
  if (shoulders) return { x: shoulders.x, y: shoulders.y - radius * 1.4, visibility: 1 };
  return null;
}

function headGeometry(points: OverlayPoint[], playerHeight: number, cap: number): { centre: OverlayPoint; radius: number } | null {
  const left = points[L.lShoulder];
  const right = points[L.rShoulder];
  const shoulderWidth = seen(left) && seen(right) ? Math.hypot(left.x - right.x, left.y - right.y) : playerHeight * 0.18;
  const hip = points[L.lHip];
  const torso = seen(left) && seen(hip) ? Math.hypot(left.x - hip.x, left.y - hip.y) : shoulderWidth;
  const radius = Math.min(0.16 * Math.max(shoulderWidth, torso), 0.06 * playerHeight, cap);
  const centre = headCentre(points, radius);
  return !centre || !(radius >= 2) ? null : { centre, radius };
}

function drawHead(ctx: CanvasRenderingContext2D, points: OverlayPoint[], playerHeight: number, cap: number) {
  const head = headGeometry(points, playerHeight, cap);
  if (!head) return;
  const { centre, radius } = head;
  ctx.beginPath();
  ctx.arc(centre.x, centre.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(244,242,236,0.16)';
  ctx.fill();
  ctx.lineWidth = Math.max(2, radius * 0.18);
  ctx.strokeStyle = OVERLAY_OUTLINE;
  ctx.stroke();
  ctx.strokeStyle = OVERLAY_BODY;
  ctx.lineWidth = Math.max(1.5, radius * 0.12);
  ctx.stroke();
}

const finite = (p: OverlayPoint) => Number.isFinite(p.x) && Number.isFinite(p.y);

/** Points sorted by angle around their centroid, so joining them in order never crosses itself */
export function orderAroundCentre<T extends { x: number; y: number }>(pts: T[]): T[] {
  const cx = pts.reduce((sum, p) => sum + p.x, 0) / pts.length, cy = pts.reduce((sum, p) => sum + p.y, 0) / pts.length;
  return [...pts].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
}

/** Soft filled torso behind the limbs, only when both shoulders and both hips are seen */
function drawTorso(ctx: CanvasRenderingContext2D, points: OverlayPoint[], edge: number) {
  const corners = [L.lShoulder, L.rShoulder, L.rHip, L.lHip].map((i) => points[i]);
  if (!corners.every((p) => seen(p) && finite(p))) return;
  // Ordered by angle around the centre, so a side-on or twisted stance never makes a self-crossing bowtie
  const quad = orderAroundCentre(corners);
  ctx.beginPath();
  quad.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = 'rgba(240,226,190,0.14)'; ctx.fill();
  ctx.lineWidth = Math.max(1, edge * 0.5); ctx.strokeStyle = 'rgba(240,226,190,0.3)'; ctx.stroke();
}

/** A tapered neck from the shoulder midpoint to the head, so the head never floats */
function drawNeck(ctx: CanvasRenderingContext2D, points: OverlayPoint[], height: number, cap: number, width: number, edge: number) {
  const l = points[L.lShoulder], r = points[L.rShoulder];
  const head = headGeometry(points, height, cap);
  if (!head || !seen(l) || !seen(r)) return;
  const mid = { x: (l.x + r.x) / 2, y: (l.y + r.y) / 2, visibility: 1 };
  const dx = head.centre.x - mid.x, dy = head.centre.y - mid.y, len = Math.hypot(dx, dy);
  if (!(len > head.radius * 1.05)) return;
  // End at the head's edge, so the neck sits under the head
  const end = { x: head.centre.x - (dx / len) * head.radius * 0.8, y: head.centre.y - (dy / len) * head.radius * 0.8, visibility: 1 };
  drawLimb(ctx, mid, end, [0.8, 0.5], width, FIGURE_FRONT, edge);
}

/** A small hand cue past a wrist that ends a drawn forearm */
function drawHand(ctx: CanvasRenderingContext2D, elbow: OverlayPoint, wrist: OverlayPoint, width: number, colour: string, edge: number) {
  const dx = wrist.x - elbow.x, dy = wrist.y - elbow.y, len = Math.hypot(dx, dy);
  if (!(len > 1e-6)) return;
  const tip = { x: wrist.x + (dx / len) * width * 1.4, y: wrist.y + (dy / len) * width * 1.4, visibility: 1 };
  drawLimb(ctx, wrist, tip, [0.55, 0.4], width, colour, edge);
}

/** A short foot resting on the ground line, from an ankle that ends a drawn shin; toes point the way the body faces */
function drawFoot(ctx: CanvasRenderingContext2D, ankle: OverlayPoint, facing: number, width: number, colour: string, edge: number) {
  const tip = { x: ankle.x + facing * width * 2, y: ankle.y + width * 0.35, visibility: 1 };
  drawLimb(ctx, { x: ankle.x, y: ankle.y + width * 0.2, visibility: 1 }, tip, [0.5, 0.4], width, colour, edge);
}

function drawArc(ctx: CanvasRenderingContext2D, a: OverlayPoint, joint: OverlayPoint, c: OverlayPoint, radius: number, width: number, colour: string) {
  const start = Math.atan2(a.y - joint.y, a.x - joint.x);
  const end = Math.atan2(c.y - joint.y, c.x - joint.x);
  let sweep = end - start;
  while (sweep > Math.PI) sweep -= Math.PI * 2;
  while (sweep < -Math.PI) sweep += Math.PI * 2;
  ctx.beginPath();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.arc(joint.x, joint.y, radius, start, start + sweep, sweep < 0);
  ctx.stroke();
}

function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, onTarget: boolean, scale: number) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.6, 1.8 * scale);
  if (onTarget) {
    ctx.strokeStyle = OVERLAY_GOLD;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 4 * scale, y + 4 * scale);
    ctx.lineTo(x + 10 * scale, y - 5 * scale);
    ctx.stroke();
  } else {
    ctx.strokeStyle = OVERLAY_RED;
    ctx.beginPath();
    ctx.moveTo(x, y - 4 * scale);
    ctx.lineTo(x + 8 * scale, y + 4 * scale);
    ctx.moveTo(x + 8 * scale, y - 4 * scale);
    ctx.lineTo(x, y + 4 * scale);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPill(
  ctx: CanvasRenderingContext2D, text: string, x: number, y: number, colour: string, onTarget: boolean, scale: number,
  bounds: { width: number; height: number },
) {
  ctx.save();
  const font = Math.max(12, Math.round(13 * Math.min(scale, 2.2)));
  ctx.font = `600 ${font}px Inter, system-ui, sans-serif`;
  const textWidth = ctx.measureText(text).width;
  const mark = 14 * scale;
  const padX = 8 * scale;
  const height = 22 * scale;
  let left = x - (textWidth + mark) / 2;
  let top = y - height / 2;
  left = Math.min(bounds.width - textWidth - mark - padX * 2, Math.max(4, left));
  top = Math.min(bounds.height - height - 4, Math.max(4, top));
  ctx.fillStyle = 'rgba(11,11,11,0.88)';
  ctx.beginPath();
  ctx.roundRect(left, top, textWidth + mark + padX * 2, height, 8 * scale);
  ctx.fill();
  ctx.fillStyle = '#F4F2EC';
  ctx.fillText(text, left + padX, top + height * 0.72);
  drawMark(ctx, left + padX + textWidth + 2 * scale, top + height * 0.55, onTarget, scale);
  ctx.restore();
}

function drawGuides(ctx: CanvasRenderingContext2D, points: OverlayPoint[], guides: OverlayGuide[], colour: string, width: number, playerHeight: number, scale: number) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash([5 * scale, 4 * scale]);
  ctx.lineCap = 'round';
  for (const guide of guides) {
    if (guide.kind === 'vertical') {
      const at = points[guide.at];
      if (!seen(at)) continue;
      ctx.beginPath();
      ctx.moveTo(at.x, at.y - playerHeight * 0.22);
      ctx.lineTo(at.x, at.y + playerHeight * 0.04);
      ctx.stroke();
    } else if (guide.kind === 'plumb') {
      const at = points[guide.at];
      const nose = points[guide.nose];
      if (!seen(at) || !seen(nose)) continue;
      ctx.beginPath();
      ctx.moveTo(at.x, at.y);
      ctx.lineTo(at.x, nose.y);
      ctx.moveTo(nose.x, nose.y);
      ctx.lineTo(at.x, nose.y);
      ctx.stroke();
    } else if (guide.kind === 'batAngle') {
      const a = points[guide.a];
      const b = points[guide.b];
      if (!seen(a) || !seen(b)) continue;
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      if (length < 4) continue;
      // The bat, solid; the vertical it is measured from, dashed; and the arc between them
      ctx.setLineDash([]);
      ctx.lineWidth = width * 1.8;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      const down = b.y >= a.y ? 1 : -1;
      ctx.setLineDash([5 * scale, 4 * scale]);
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(a.x, a.y + down * length * 0.9);
      ctx.stroke();
      ctx.setLineDash([]);
      const from = down > 0 ? Math.PI / 2 : -Math.PI / 2;
      const to = Math.atan2(b.y - a.y, b.x - a.x);
      let delta = to - from;
      while (delta > Math.PI) delta -= 2 * Math.PI;
      while (delta < -Math.PI) delta += 2 * Math.PI;
      ctx.beginPath();
      ctx.arc(a.x, a.y, length * 0.42, from, from + delta, delta < 0);
      ctx.stroke();
      ctx.setLineDash([5 * scale, 4 * scale]);
    } else if (guide.kind === 'bat') {
      const a = points[guide.a];
      const b = points[guide.b];
      if (!seen(a) || !seen(b)) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export type PaintOverlayOptions = {
  mode: Mode;
  hand: Hand;
  highlights?: OverlayHighlight[];
  /** Device-pixel scale. 1 on the results figure, the canvas-to-screen ratio on video. */
  scale?: number;
  /** Hard cap on the head circle, in the same pixels as the points. */
  headCap?: number;
  /** Draw the bat line, only when the bat ends (BAT_HANDLE, BAT_TOE) are real readings for this frame. Never a guessed angle. */
  bat?: boolean;
  /** The figure on its own dark panel: tapered limbs, joint nodes, lead side and back side told apart, and a ground line. */
  panel?: boolean;
};

const PANEL_FILL = 0.8;
const GROUND_ROOM = 1.06;

type Box = { x0: number; x1: number; y0: number; y1: number };

function bodyBox(points: OverlayPoint[]): Box | null {
  const body = OVERLAY_JOINTS.map((i) => points[i]).filter(seen);
  if (body.length < 4) return null;
  const xs = body.map((p) => p.x), ys = body.map((p) => p.y);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

function torsoCentre(points: OverlayPoint[]): OverlayPoint | null {
  const ids = [L.lShoulder, L.rShoulder, L.lHip, L.rHip].map((i) => points[i]).filter(seen);
  if (ids.length < 3) return null;
  return { x: ids.reduce((s, p) => s + p.x, 0) / ids.length, y: ids.reduce((s, p) => s + p.y, 0) / ids.length };
}

const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const quantile = (v: number[], q: number) => { const s = [...v].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };

/** One scale and one anchor for a whole clip, so the figure does not jump in size when a joint drops out on one frame. */
export type PanelFit = { k: number; torso: OverlayPoint };

/**
 * Worked out once per clip from the frames where the whole body was seen (at least 8 of the 12 body joints): the scale
 * from the large end of the body boxes so feet and ground line fit, the anchor from the torso. Frames are normalised 0..1.
 */
export function clipFit(frames: OverlayPoint[][], w: number, h: number): PanelFit | null {
  const heights: number[] = [], widths: number[] = [], offX: number[] = [], offY: number[] = [];
  for (const lm of frames) {
    const px = lm.map((p) => ({ x: p.x * w, y: p.y * h, visibility: p.visibility }));
    const seenCount = OVERLAY_JOINTS.filter((i) => i !== L.nose && seen(px[i])).length;
    const box = bodyBox(px), torso = torsoCentre(px);
    if (seenCount < 8 || !box || !torso) continue;
    heights.push(box.y1 - box.y0); widths.push(box.x1 - box.x0);
    offX.push((box.x0 + box.x1) / 2 - torso.x); offY.push((box.y0 + box.y1) / 2 - torso.y);
  }
  if (heights.length === 0) return null;
  const bh = quantile(heights, 0.9) * GROUND_ROOM, bw = quantile(widths, 0.9);
  if (!(bh > 0 && bw > 0)) return null;
  const k = Math.min(PANEL_FILL * h / bh, PANEL_FILL * w / bw, 3.5);
  return { k, torso: { x: w / 2 - median(offX) * k, y: h / 2 - median(offY) * k } };
}

const fitCache = new WeakMap<object, { w: number; h: number; fit: PanelFit | null }>();
/** clipFit, worked out once per clip and panel size. */
export function stableFit(frames: OverlayPoint[][], w: number, h: number): PanelFit | null {
  const hit = fitCache.get(frames);
  if (hit && hit.w === w && hit.h === h) return hit.fit;
  const fit = clipFit(frames, w, h);
  fitCache.set(frames, { w, h, fit });
  return fit;
}

/**
 * Places the body in a w by h panel. With a clip fit the scale is the clip's one stable scale and the figure is anchored by
 * the torso, then nudged so the whole body and the ground line stay inside the panel. Without one, this frame alone is
 * centred and scaled to fill about 80% of the panel. Pixel points in, pixel points out.
 */
export function fitToPanel(points: OverlayPoint[], w: number, h: number, fit?: PanelFit | null): OverlayPoint[] {
  const box = bodyBox(points);
  if (!box) return points;
  const torso = torsoCentre(points);
  let place: (p: OverlayPoint) => OverlayPoint;
  if (fit && torso) {
    place = (p) => ({ x: fit.torso.x + (p.x - torso.x) * fit.k, y: fit.torso.y + (p.y - torso.y) * fit.k, visibility: p.visibility });
  } else {
    const bw = box.x1 - box.x0, bh = (box.y1 - box.y0) * GROUND_ROOM;
    if (!(bw > 0 && bh > 0)) return points;
    const k = Math.min(PANEL_FILL * h / bh, PANEL_FILL * w / bw, 3.5);
    const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
    place = (p) => ({ x: w / 2 + (p.x - cx) * k, y: h / 2 + (p.y - cy) * k, visibility: p.visibility });
  }
  const placed = points.map(place);
  const out = bodyBox(placed);
  if (!out) return placed;
  // Keep every body joint, the feet and the ground line inside a small margin
  const mx = 0.06 * w, my = 0.06 * h;
  const dy = out.y1 + (out.y1 - out.y0) * (GROUND_ROOM - 1) > h - my ? h - my - (out.y1 + (out.y1 - out.y0) * (GROUND_ROOM - 1)) : out.y0 < my ? my - out.y0 : 0;
  const dx = out.x1 > w - mx ? w - mx - out.x1 : out.x0 < mx ? mx - out.x0 : 0;
  return dx === 0 && dy === 0 ? placed : placed.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy }));
}

/** Width of a limb at each end, as a share of the body width: thick at the root, thin at the end. */
function taper(a: number, b: number): [number, number] {
  const ends = [L.lWrist, L.rWrist, L.lAnkle, L.rAnkle];
  const root = [L.lShoulder, L.rShoulder, L.lHip, L.rHip];
  if (root.includes(a) && root.includes(b)) return [0.8, 0.8];
  const [from, to] = root.includes(a) || (!ends.includes(a) && ends.includes(b)) ? [a, b] : [b, a];
  const hipSide = from === L.lHip || from === L.rHip || to === L.lKnee || to === L.rKnee || to === L.lAnkle || to === L.rAnkle;
  if (ends.includes(to)) return hipSide ? [0.95, 0.55] : [0.8, 0.5];
  return hipSide ? [1.25, 0.95] : [1.0, 0.8];
}

function limbShape(ctx: CanvasRenderingContext2D, a: OverlayPoint, b: OverlayPoint, wa: number, wb: number) {
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const nx = Math.sin(angle), ny = -Math.cos(angle);
  ctx.beginPath();
  ctx.moveTo(a.x + nx * wa, a.y + ny * wa);
  ctx.lineTo(b.x + nx * wb, b.y + ny * wb);
  ctx.arc(b.x, b.y, wb, angle - Math.PI / 2, angle + Math.PI / 2);
  ctx.lineTo(a.x - nx * wa, a.y - ny * wa);
  ctx.arc(a.x, a.y, wa, angle + Math.PI / 2, angle + Math.PI * 1.5);
  ctx.closePath();
}

/** A tapered limb: a thin ink edge, then the fill. Never a flat bar. */
function drawLimb(ctx: CanvasRenderingContext2D, a: OverlayPoint, b: OverlayPoint, ends: [number, number], width: number, colour: string, edge: number) {
  const wa = (width * ends[0]) / 2, wb = (width * ends[1]) / 2;
  limbShape(ctx, a, b, wa, wb);
  ctx.lineWidth = edge; ctx.strokeStyle = FIGURE_INK; ctx.stroke();
  ctx.fillStyle = colour; ctx.fill();
}

function drawNode(ctx: CanvasRenderingContext2D, p: OverlayPoint, radius: number, colour: string) {
  ctx.beginPath(); ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = FIGURE_INK; ctx.fill();
  ctx.lineWidth = Math.max(1.2, radius * 0.45); ctx.strokeStyle = colour; ctx.stroke();
}

function drawGround(ctx: CanvasRenderingContext2D, points: OverlayPoint[], height: number, scale: number) {
  const feet = [L.lAnkle, L.rAnkle].map((i) => points[i]).filter(seen);
  if (feet.length === 0) return;
  const y = Math.max(...feet.map((f) => f.y)) + height * 0.025;
  const w = ctx.canvas.width;
  const g = ctx.createLinearGradient(w * 0.1, 0, w * 0.9, 0);
  g.addColorStop(0, 'rgba(240,226,190,0)'); g.addColorStop(0.5, 'rgba(240,226,190,0.4)'); g.addColorStop(1, 'rgba(240,226,190,0)');
  ctx.strokeStyle = g; ctx.lineWidth = Math.max(1, scale); ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(w * 0.1, y); ctx.lineTo(w * 0.9, y); ctx.stroke();
}

/**
 * Display only. When both real bat ends are present, moves them together so the handle sits at the batter's grip: the
 * midpoint of the two hand cues, or the one hand cue that is visible. The vector from handle to toe is unchanged, so the
 * measured angle and length are exact. With no bat reading, or no visible wrist, nothing moves; with no reading, nothing is made up.
 */
export function anchorBatToHands(points: OverlayPoint[], handWidth: number): OverlayPoint[] {
  const bh = points[BAT_HANDLE], bt = points[BAT_TOE];
  if (!bh || !bt || !seen(bh) || !seen(bt) || !finite(bh) || !finite(bt)) return points;
  const cue = (elbow: number, wrist: number): OverlayPoint | null => {
    const w = points[wrist], e = points[elbow];
    if (!seen(w) || !finite(w)) return null;
    if (seen(e) && finite(e)) {
      const dx = w.x - e.x, dy = w.y - e.y, len = Math.hypot(dx, dy);
      if (len > 1e-6) return { x: w.x + (dx / len) * handWidth * 1.4, y: w.y + (dy / len) * handWidth * 1.4, visibility: 1 };
    }
    return { x: w.x, y: w.y, visibility: 1 };
  };
  const hands = [cue(L.lElbow, L.lWrist), cue(L.rElbow, L.rWrist)].filter((c): c is OverlayPoint => c !== null);
  if (hands.length === 0) return points;
  const grip = { x: hands.reduce((s, c) => s + c.x, 0) / hands.length, y: hands.reduce((s, c) => s + c.y, 0) / hands.length };
  const mx = grip.x - bh.x, my = grip.y - bh.y;
  const out = points.slice();
  out[BAT_HANDLE] = { ...bh, x: bh.x + mx, y: bh.y + my };
  out[BAT_TOE] = { ...bt, x: bt.x + mx, y: bt.y + my };
  return out;
}

/** Draws the simplified body, then the scored highlights, in the coordinate space of `points`. */
export function paintOverlay(ctx: CanvasRenderingContext2D, rawPoints: OverlayPoint[], options: PaintOverlayOptions) {
  const scale = options.scale ?? 1;
  const box = playerBox(rawPoints);
  if (box.height < 8) return;
  // On the panel the bat is moved into the batter's hands (same angle and length), so the panel bat and the highlight guide share one line
  const points = options.panel ? anchorBatToHands(rawPoints, Math.max(6 * scale, 0.03 * box.height)) : rawPoints;
  const bodyWidth = Math.max(5 * scale, 0.022 * box.height);
  const outline = 2.5 * scale;
  const highlighted = new Set<string>();
  for (const highlight of options.highlights ?? []) {
    for (const limb of highlight.limbs) {
      for (let i = 0; i < limb.length - 1; i++) highlighted.add(`${limb[i]}:${limb[i + 1]}`);
    }
  }
  const covered = (a: number, b: number) => highlighted.has(`${a}:${b}`) || highlighted.has(`${b}:${a}`);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const bones: { points: OverlayPoint[]; quiet: boolean; ids?: [number, number] }[] = [];
  for (const [a, b] of OVERLAY_BONES) {
    if (covered(a, b) || !seen(points[a]) || !seen(points[b])) continue;
    bones.push({ points: [points[a], points[b]], quiet: boneIsQuiet(a, b, options.mode, options.hand), ids: [a, b] });
  }
  const left = points[L.lShoulder];
  const right = points[L.rShoulder];
  const hips = points[L.lHip] && points[L.rHip] && seen(points[L.lHip]) && seen(points[L.rHip]) && seen(left) && seen(right)
    ? [
        { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2, visibility: 1 },
        { x: (points[L.lHip].x + points[L.rHip].x) / 2, y: (points[L.lHip].y + points[L.rHip].y) / 2, visibility: 1 },
      ]
    : null;
  if (hips) bones.unshift({ points: hips, quiet: false });

  if (options.panel) {
    drawGround(ctx, points, box.height, scale);
    // A knee that is missing, with hip and ankle usable, is bridged as one piece; otherwise the leg is left out cleanly
    for (const [hip, knee, ankle] of [[L.lHip, L.lKnee, L.lAnkle], [L.rHip, L.rKnee, L.rAnkle]]) {
      if (!seen(points[knee]) && seen(points[hip]) && seen(points[ankle]) && !covered(hip, ankle)) {
        bones.push({ points: [points[hip], points[ankle]], quiet: boneIsQuiet(hip, knee, options.mode, options.hand), ids: [hip, ankle] });
      }
    }
    const panelWidth = Math.max(6 * scale, 0.03 * box.height);
    const edge = 2 * scale;
    const quietJoints = new Set<number>(), loudJoints = new Set<number>();
    for (const bone of bones) for (const id of bone.ids ?? []) (bone.quiet ? quietJoints : loudJoints).add(id);
    drawTorso(ctx, points, edge);
    drawNeck(ctx, points, box.height, options.headCap ?? 22 * scale, panelWidth, edge);
    // Back side first so the lead side sits on top
    for (const bone of bones.filter((bone) => bone.quiet)) {
      drawLimb(ctx, bone.points[0], bone.points[1], bone.ids ? taper(bone.ids[0], bone.ids[1]) : [0.8, 0.8], panelWidth, FIGURE_BACK, edge);
    }
    for (const bone of bones.filter((bone) => !bone.quiet)) {
      drawLimb(ctx, bone.points[0], bone.points[1], bone.ids ? taper(bone.ids[0], bone.ids[1]) : [0.8, 0.8], panelWidth, bone.ids ? FIGURE_FRONT : 'rgba(240,226,190,0.78)', edge);
    }
    // A node belongs to a drawn bone. A lone joint with no limb is never drawn as a floating dot.
    const drawn = new Set<number>();
    for (const bone of bones) for (const id of bone.ids ?? []) drawn.add(id);
    for (const highlight of options.highlights ?? []) for (const limb of highlight.limbs) for (const id of limb) drawn.add(id);
    for (const index of OVERLAY_JOINTS) {
      if (index === L.nose || !seen(points[index]) || !drawn.has(index)) continue;
      drawNode(ctx, points[index], panelWidth * 0.42, quietJoints.has(index) && !loudJoints.has(index) ? FIGURE_BACK : FIGURE_FRONT);
    }
    // Hands and feet only where the forearm or shin is drawn, so no cue ever floats
    // A scored highlight draws its own limb, so a forearm or shin counts as drawn when it is a bone OR part of an active highlight
    const boneIds = new Set(bones.filter((b) => b.ids).map((b) => `${b.ids![0]}:${b.ids![1]}`));
    for (const highlight of options.highlights ?? []) {
      for (const limb of highlight.limbs) for (let i = 0; i < limb.length - 1; i++) if (seen(points[limb[i]]) && seen(points[limb[i + 1]])) boneIds.add(`${limb[i]}:${limb[i + 1]}`);
    }
    const hasBone = (a: number, b: number) => boneIds.has(`${a}:${b}`) || boneIds.has(`${b}:${a}`);
    const colourOf = (id: number) => (quietJoints.has(id) && !loudJoints.has(id) ? FIGURE_BACK : FIGURE_FRONT);
    for (const [elbow, wrist] of [[L.lElbow, L.lWrist], [L.rElbow, L.rWrist]]) {
      if (hasBone(elbow, wrist) && finite(points[wrist])) drawHand(ctx, points[elbow], points[wrist], panelWidth, colourOf(wrist), edge);
    }
    const nose = points[L.nose], hipMid = seen(points[L.lHip]) && seen(points[L.rHip]) ? (points[L.lHip].x + points[L.rHip].x) / 2 : null;
    const facing = seen(nose) && hipMid !== null && Math.abs(nose.x - hipMid) > 1e-6 ? Math.sign(nose.x - hipMid) : 1;
    for (const [knee, ankle, hip] of [[L.lKnee, L.lAnkle, L.lHip], [L.rKnee, L.rAnkle, L.rHip]]) {
      if ((hasBone(knee, ankle) || hasBone(hip, ankle)) && finite(points[ankle])) drawFoot(ctx, points[ankle], facing, panelWidth, colourOf(ankle), edge);
    }
    // The bat, from real readings only: both ends must be present for this frame. Nothing is guessed.
    const bh = points[BAT_HANDLE], bt = points[BAT_TOE];
    if (options.bat && options.mode === 'batting' && bh && bt && seen(bh) && seen(bt) && finite(bh) && finite(bt)) {
      drawLimb(ctx, bh, bt, [0.45, 0.6], panelWidth, 'rgba(240,226,190,0.55)', edge);
    }
  } else {
    for (const bone of bones.filter((bone) => bone.quiet)) outlined(ctx, bone.points, OVERLAY_QUIET, bodyWidth, outline);
    for (const bone of bones.filter((bone) => !bone.quiet)) outlined(ctx, bone.points, OVERLAY_BODY, bodyWidth, outline);
  }
  drawHead(ctx, points, box.height, options.headCap ?? 22 * scale);

  const highlightWidth = bodyWidth * 1.45;
  const arcWidth = bodyWidth * 0.55;
  const arcRadius = 0.055 * box.height;
  for (const highlight of options.highlights ?? []) {
    for (const limb of highlight.limbs) {
      outlined(ctx, limb.map((index) => points[index]), highlight.colour, highlightWidth, outline);
    }
    if (highlight.arc) {
      const [a, joint, c] = highlight.arc;
      if (seen(points[a]) && seen(points[joint]) && seen(points[c])) {
        drawArc(ctx, points[a], points[joint], points[c], arcRadius, arcWidth, highlight.colour);
      }
    }
    if (highlight.verticalArc && seen(points[highlight.verticalArc.shoulder]) && seen(points[highlight.verticalArc.wrist])) {
      const shoulder = points[highlight.verticalArc.shoulder];
      const wrist = points[highlight.verticalArc.wrist];
      const aim = Math.atan2(wrist.y - shoulder.y, wrist.x - shoulder.x);
      ctx.beginPath();
      ctx.strokeStyle = highlight.colour;
      ctx.lineWidth = arcWidth;
      ctx.arc(shoulder.x, shoulder.y, arcRadius, -Math.PI / 2, aim, aim > -Math.PI / 2);
      ctx.stroke();
    }
    drawGuides(ctx, points, highlight.guides, highlight.colour, arcWidth, box.height, scale);
    if (highlight.joint != null && seen(points[highlight.joint])) {
      const joint = points[highlight.joint];
      ctx.beginPath();
      ctx.arc(joint.x, joint.y, highlightWidth * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = highlight.colour;
      ctx.fill();
    }
    const anchor = highlight.joint != null && seen(points[highlight.joint])
      ? points[highlight.joint]
      : highlight.guides[0]?.kind === 'plumb' && seen(points[highlight.guides[0].nose])
        ? points[highlight.guides[0].nose]
        : highlight.limbs[0] && seen(points[highlight.limbs[0][0]])
          ? points[highlight.limbs[0][0]]
          : null;
    if (anchor) {
      drawPill(ctx, highlight.label, anchor.x, anchor.y - box.height * 0.08, highlight.colour, highlight.onTarget, scale, {
        width: ctx.canvas.width / (ctx.getTransform().a || 1),
        height: ctx.canvas.height / (ctx.getTransform().d || 1),
      });
    }
  }
  ctx.restore();
}

/** A small clock in the corner of a replay, so the skeleton is not the only thing on screen. */
export function paintTimeBadge(ctx: CanvasRenderingContext2D, seconds: number, scale = 1) {
  const text = `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}`;
  ctx.save();
  ctx.font = `600 ${Math.max(12, 13 * scale)}px Inter, system-ui, sans-serif`;
  const width = ctx.measureText(text).width + 16 * scale;
  const height = 22 * scale;
  ctx.fillStyle = 'rgba(11,11,11,0.88)';
  ctx.beginPath();
  ctx.roundRect(8 * scale, 8 * scale, width, height, 8 * scale);
  ctx.fill();
  ctx.fillStyle = '#BEBEC4';
  ctx.fillText(text, 16 * scale, 8 * scale + height * 0.72);
  ctx.restore();
}
