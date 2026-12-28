// Net Lab match simulation. Pure helpers shared by the API, the website and the phone.
// A delivery is one recorded ball. Runs on the card are the player's, when they have set them,
// otherwise the tracker's projected runs. Nothing here talks to the database.

import { parsePace, type PaceEstimate } from './pace';

export const NET_LAB_BUCKET = 'net-lab-clips';
export const OPEN_MINUTES = 30;
export const OPEN_BALL_CAP = 60;
export const CLIP_BYTES = 40 * 1024 * 1024;

export const OVER_CHOICES = ['1', '3', '5', 'open'] as const;
export type OverChoice = (typeof OVER_CHOICES)[number];

export const HANDS = ['RHB', 'LHB'] as const;
export type Hand = (typeof HANDS)[number];

export const CAMERA_ENDS = ['bowler', 'batter'] as const;
export type CameraEnd = (typeof CAMERA_ENDS)[number];

export const LINES = ['wide_off', 'off', 'middle', 'leg', 'down_leg'] as const;
export type Line = (typeof LINES)[number];

export const LENGTHS = ['yorker', 'full', 'good', 'short'] as const;
export type Length = (typeof LENGTHS)[number];

export const RUNS = [0, 1, 2, 3, 4, 6] as const;
export type RunValue = (typeof RUNS)[number];

export const ANALYSIS_STATES = ['pending', 'processing', 'ready', 'manual'] as const;
export type AnalysisState = (typeof ANALYSIS_STATES)[number];

export const CLIP_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'] as const;
export type ClipType = (typeof CLIP_TYPES)[number];

export const LINE_LABEL: Record<Line, string> = {
  wide_off: 'Wide off',
  off: 'Off',
  middle: 'Middle',
  leg: 'Leg',
  down_leg: 'Down leg',
};

export const LENGTH_LABEL: Record<Length, string> = {
  yorker: 'Yorker',
  full: 'Full',
  good: 'Good',
  short: 'Short',
};

export const OVER_LABEL: Record<OverChoice, string> = {
  '1': '1 over',
  '3': '3 overs',
  '5': '5 overs',
  open: 'Open',
};

export const CAMERA_LABEL: Record<CameraEnd, string> = {
  bowler: 'Behind bowler',
  batter: 'Behind batter',
};

/** Colour of a bounce or a wagon ray. A wicket wins over the runs. */
export const RUN_COLOUR: Record<RunValue, string> = {
  0: '#94A3B8',
  1: '#E4FF8F',
  2: '#C6FF1A',
  3: '#C6FF1A',
  4: '#C6FF1A',
  6: '#FDE68A',
};
export const WICKET_COLOUR = '#F87171';

export type Scorecard = { runs: number; wickets: number; overs: string; runRate: string; balls: number };

export type PitchDot = { x: number; y: number };

export type NetLabBall = {
  id: string;
  index: number;
  label: string;
  state: AnalysisState;
  clipUrl: string | null;
  ballSpeedKph: number | null;
  /** The stored pace range with its confidence and provenance. Null for balls read before it was recorded: no range is made for them. */
  pace: PaceEstimate | null;
  shotSpeedKph: number | null;
  line: Line | null;
  length: Length | null;
  lineLabel: string | null;
  lengthLabel: string | null;
  projectedRuns: RunValue | null;
  /** The player's own runs, when they have tapped one. */
  runs: RunValue | null;
  /** What the scorecard, the pitch and the wagon use. */
  scoredRuns: RunValue;
  wicket: boolean;
  /** Degrees from straight down the ground. Positive is the off side. */
  wagonDeg: number | null;
  pitch: PitchDot | null;
  note: string | null;
  colour: string;
};

export type NetLabSession = {
  id: string;
  overs: OverChoice;
  handedness: Hand;
  cameraEnd: CameraEnd;
  startedAt: string;
  endsAt: string | null;
  balls: NetLabBall[];
  score: Scorecard;
  full: boolean;
  fullReason: string | null;
};

export type SessionSummary = {
  id: string;
  overs: OverChoice;
  handedness: Hand;
  cameraEnd: CameraEnd;
  startedAt: string;
  balls: number;
  runs: number;
  wickets: number;
};

const LINE_X: Record<Line, number> = {
  wide_off: 0.14,
  off: 0.32,
  middle: 0.5,
  leg: 0.68,
  down_leg: 0.86,
};

const LENGTH_Y: Record<Length, number> = {
  yorker: 0.16,
  full: 0.32,
  good: 0.5,
  short: 0.72,
};

export function isOverChoice(value: unknown): value is OverChoice {
  return typeof value === 'string' && (OVER_CHOICES as readonly string[]).includes(value);
}

export function isHand(value: unknown): value is Hand {
  return value === 'RHB' || value === 'LHB';
}

export function isCameraEnd(value: unknown): value is CameraEnd {
  return value === 'bowler' || value === 'batter';
}

export function isRunValue(value: unknown): value is RunValue {
  return typeof value === 'number' && (RUNS as readonly number[]).includes(value);
}

export function isLine(value: unknown): value is Line {
  return typeof value === 'string' && (LINES as readonly string[]).includes(value);
}

export function isLength(value: unknown): value is Length {
  return typeof value === 'string' && (LENGTHS as readonly string[]).includes(value);
}

export function isAnalysisState(value: unknown): value is AnalysisState {
  return typeof value === 'string' && (ANALYSIS_STATES as readonly string[]).includes(value);
}

export function clipType(contentType: string): ClipType | null {
  const base = contentType.split(';')[0].trim().toLowerCase();
  if (base === 'video/mp4' || base === 'video/webm' || base === 'video/quicktime') return base;
  return null;
}

export function extensionFor(contentType: string): 'mp4' | 'webm' | 'mov' | null {
  const type = clipType(contentType);
  if (type === 'video/mp4') return 'mp4';
  if (type === 'video/webm') return 'webm';
  if (type === 'video/quicktime') return 'mov';
  return null;
}

/** 0 is the first ball of the session: 1.1, then 1.2, up to 1.6, then 2.1. */
export function ballLabel(index: number): string {
  const over = Math.floor(index / 6) + 1;
  const ball = (index % 6) + 1;
  return `${over}.${ball}`;
}

/** Cricket overs: 6 balls is 1.0, 7 balls is 1.1. */
export function oversText(legalBalls: number): string {
  const whole = Math.floor(legalBalls / 6);
  const part = legalBalls % 6;
  return `${whole}.${part}`;
}

export function runRate(runs: number, legalBalls: number): string {
  if (legalBalls <= 0) return '0.00';
  return (runs / (legalBalls / 6)).toFixed(2);
}

export function scorecard(balls: Array<{ scoredRuns: number; wicket: boolean }>): Scorecard {
  const runs = balls.reduce((sum, ball) => sum + ball.scoredRuns, 0);
  const wickets = balls.reduce((sum, ball) => sum + (ball.wicket ? 1 : 0), 0);
  return { runs, wickets, overs: oversText(balls.length), runRate: runRate(runs, balls.length), balls: balls.length };
}

/**
 * Bounce on a pitch drawn from behind the bowler, batter at the top.
 * For a right-hander the off side is the left of that picture. A left-hander is mirrored
 * so "off" stays on their off side.
 */
export function pitchPoint(line: Line, length: Length, hand: Hand): PitchDot {
  const x = LINE_X[line];
  return { x: hand === 'RHB' ? x : 1 - x, y: LENGTH_Y[length] };
}

/**
 * End of a wagon ray. 0 is straight, toward the bowler (up the page).
 * Positive degrees turn toward the off side.
 */
export function wagonEnd(deg: number, hand: Hand, radius: number): PitchDot {
  const signed = hand === 'RHB' ? deg : -deg;
  const rad = (signed * Math.PI) / 180;
  return { x: Math.sin(rad) * radius, y: -Math.cos(rad) * radius };
}

export function outcomeColour(runs: RunValue, wicket: boolean): string {
  return wicket ? WICKET_COLOUR : RUN_COLOUR[runs];
}

export function ballsAllowed(overs: OverChoice): number {
  if (overs === '1') return 6;
  if (overs === '3') return 18;
  if (overs === '5') return 30;
  return OPEN_BALL_CAP;
}

export function sessionClosed(input: { overs: OverChoice; endsAt: string | null; ballCount: number }, now: Date): string | null {
  if (input.ballCount >= ballsAllowed(input.overs)) {
    return input.overs === 'open' ? 'This open session is full.' : 'Those overs are complete.';
  }
  if (input.overs === 'open' && input.endsAt) {
    const ends = new Date(input.endsAt).getTime();
    if (Number.isFinite(ends) && now.getTime() > ends) return 'This open session has reached 30 minutes.';
  }
  return null;
}

export function groupCount(values: Array<string | null>, order: readonly string[], label: (key: string) => string): string {
  const counts = new Map<string, number>();
  for (const value of values) {
    if (!value) continue;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  const parts = order.filter((key) => counts.has(key)).map((key) => `${label(key)} ${counts.get(key)}`);
  return parts.join(', ');
}

export function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function asRun(value: unknown): RunValue | null {
  const n = asNumber(value);
  return n !== null && isRunValue(n) ? n : null;
}

export function scoredRuns(manual: RunValue | null, projected: RunValue | null): RunValue {
  return manual ?? projected ?? 0;
}

export type SessionRow = {
  id: string;
  over_choice: string;
  handedness: string;
  camera_end: string;
  started_at: string;
  ends_at: string | null;
};

export type BallRow = {
  id: string;
  session_id?: string;
  ball_index: number;
  analysis_state: string;
  ball_speed_kph: number | string | null;
  /** jsonb, present only after the pace migration and when NET_LAB_PACE_STORED is on. Read through parsePace, never trusted. */
  ball_pace?: unknown;
  shot_speed_kph: number | string | null;
  line: string | null;
  length: string | null;
  projected_runs: number | string | null;
  runs: number | string | null;
  is_wicket: boolean;
  wagon_deg: number | string | null;
  tracker_note: string | null;
  uploaded_at: string | null;
};

export function toBall(row: BallRow, hand: Hand, clipUrl: string | null): NetLabBall | null {
  if (!row.uploaded_at) return null;
  const line = isLine(row.line) ? row.line : null;
  const length = isLength(row.length) ? row.length : null;
  const manual = asRun(row.runs);
  const projected = asRun(row.projected_runs);
  const scored = scoredRuns(manual, projected);
  const speed = (value: unknown) => {
    const n = asNumber(value);
    if (n === null || n < 0 || n > 250) return null;
    return Math.round(n * 10) / 10;
  };
  const deg = asNumber(row.wagon_deg);
  return {
    id: row.id,
    index: row.ball_index,
    label: ballLabel(row.ball_index),
    state: isAnalysisState(row.analysis_state) ? row.analysis_state : 'pending',
    clipUrl,
    ballSpeedKph: speed(row.ball_speed_kph),
    pace: parsePace(row.ball_pace),
    shotSpeedKph: speed(row.shot_speed_kph),
    line,
    length,
    lineLabel: line ? LINE_LABEL[line] : null,
    lengthLabel: length ? LENGTH_LABEL[length] : null,
    projectedRuns: projected,
    runs: manual,
    scoredRuns: scored,
    wicket: row.is_wicket === true,
    wagonDeg: deg !== null && deg >= -180 && deg <= 180 ? deg : null,
    pitch: line && length ? pitchPoint(line, length, hand) : null,
    note: row.tracker_note,
    colour: outcomeColour(scored, row.is_wicket === true),
  };
}

export function toSession(row: SessionRow, balls: NetLabBall[], now = new Date()): NetLabSession | null {
  if (!isOverChoice(row.over_choice) || !isHand(row.handedness) || !isCameraEnd(row.camera_end)) return null;
  const ordered = [...balls].sort((a, b) => a.index - b.index);
  const fullReason = sessionClosed({ overs: row.over_choice, endsAt: row.ends_at, ballCount: ordered.length }, now);
  return {
    id: row.id,
    overs: row.over_choice,
    handedness: row.handedness,
    cameraEnd: row.camera_end,
    startedAt: row.started_at,
    endsAt: row.ends_at,
    balls: ordered,
    score: scorecard(ordered),
    full: fullReason !== null,
    fullReason,
  };
}
