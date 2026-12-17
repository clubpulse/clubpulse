// Pure. Turns saved analysis rows into the two Analysis views that web and phone share:
// Development (where each mark is heading) and My Progress (the marks over time).

import { shortNote, twoLines } from '@/lib/coach/simple-read';
import { ballOf, sessionStats } from '@/lib/analysis/session';

export type SessionJson = {
  speed_kph?: number | null;
  swing_px?: number | null;
  overall?: number | null;
  mode?: string;
  metrics?: Array<{ key?: string; label?: string; score?: number }>;
  bat_lift?: number | null;
  balance?: number | null;
  follow_through?: number | null;
};

export type AnalysisRow = {
  id: string;
  created_at: string;
  analysis_type: 'ball' | 'pose';
  result_json: SessionJson | null;
  coaching_paragraph: string | null;
  /** The technique session this ball belongs to, when it has one */
  session_id?: string | null;
};

export type TrendWord = 'Improving' | 'Steady' | 'Slipping';

export type DevMetric = {
  id: string;
  group: 'bowling' | 'technique';
  label: string;
  values: number[];
  current: number;
  projected: number;
  unit: string;
  higherIsBetter: boolean;
  slope: number;
  /** 0 to 100. How straight the trend is. */
  fit: number;
  word: TrendWord;
};

export type DevSession = {
  id: string;
  at: string;
  kind: 'ball' | 'pose';
  summary: string;
};

export type DevelopmentReport = {
  sessionCount: number;
  ballCount: number;
  poseCount: number;
  /** How many more ball sessions are needed before bowling has a trend. 0 when there is a trend, or no bowling yet. */
  ballGap: number;
  poseGap: number;
  ballNote: string | null;
  poseNote: string | null;
  metrics: DevMetric[];
  /** Newest first, at most 10. */
  timeline: DevSession[];
};

export type ProgressSession = {
  /** Session id, or the ball's own id for an older ball with no session */
  id: string;
  /** What goes after /sessions/ to open it */
  param: string;
  at: string;
  kind: 'ball' | 'pose';
  headline: string;
  /** At most two short lines, or null */
  note: string | null;
  ballCount: number;
  /** Average technique mark of the session, null for ball tracking */
  avgMark: number | null;
};

/** What the sessions table knows about a session, when the sessions migration is in place */
export type SessionInfo = { started_at?: string; ended_at?: string | null; report_json?: { wentWell?: unknown; mainFix?: unknown } | null };

export type ProgressReport = {
  /** Sessions listed (an older single ball counts as one session) */
  count: number;
  /** Balls tracked and balls marked across all of them */
  ballCount: number;
  poseCount: number;
  /** Latest 20 pose marks, oldest first. */
  marks: number[];
  /** Latest 20 delivery speeds, oldest first. */
  speeds: number[];
  /** Latest mark minus the first mark ever saved, null with fewer than two */
  markDelta: number | null;
  speedDelta: number | null;
  /** Newest first. */
  sessions: ProgressSession[];
};

export const CHART_POINTS = 20;

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export function linearRegression(ys: number[]): { slope: number; intercept: number; r2: number } {
  const n = ys.length;
  if (n < 2) return { slope: 0, intercept: ys[0] ?? 0, r2: 0 };
  const meanX = (n - 1) / 2;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let nume = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = i - meanX;
    const dy = ys[i] - meanY;
    nume += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const slope = denX === 0 ? 0 : nume / denX;
  const intercept = meanY - slope * meanX;
  const r2 = denX === 0 || denY === 0 ? 0 : (nume / Math.sqrt(denX * denY)) ** 2;
  return { slope, intercept, r2 };
}

/** Where the line is `stepsAhead` sessions after the last point. */
export function projectForward(reg: { slope: number; intercept: number }, stepsAhead: number, currentN: number): number {
  return reg.intercept + reg.slope * (currentN - 1 + stepsAhead);
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function trendWord(slope: number, higherIsBetter: boolean): TrendWord {
  if (Math.abs(slope) < 0.5) return 'Steady';
  const improving = higherIsBetter ? slope > 0 : slope < 0;
  return improving ? 'Improving' : 'Slipping';
}

export function trendTone(word: TrendWord): string {
  if (word === 'Improving') return '#22C55E';
  if (word === 'Slipping') return '#F87171';
  return 'rgba(255,255,255,0.45)';
}

/** Accepts a Supabase row list and drops anything that is not a saved ball or pose analysis. */
export function asAnalysisRows(data: unknown): AnalysisRow[] {
  if (!Array.isArray(data)) return [];
  const out: AnalysisRow[] = [];
  for (const row of data) {
    if (!row || typeof row !== 'object') continue;
    const r = row as Record<string, unknown>;
    const kind = r.analysis_type === 'ball' || r.analysis_type === 'pose' ? r.analysis_type : null;
    if (!kind || typeof r.id !== 'string' || typeof r.created_at !== 'string') continue;
    const json = r.result_json;
    out.push({
      id: r.id,
      created_at: r.created_at,
      analysis_type: kind,
      result_json: json && typeof json === 'object' ? json as SessionJson : null,
      coaching_paragraph: typeof r.coaching_paragraph === 'string' ? r.coaching_paragraph : null,
      session_id: typeof r.session_id === 'string' ? r.session_id : null,
    });
  }
  return out;
}

function metricOf(
  id: string,
  group: DevMetric['group'],
  label: string,
  values: number[],
  unit: string,
  higherIsBetter: boolean,
  lo: number,
  hi: number,
): DevMetric | null {
  if (values.length < 2) return null;
  const reg = linearRegression(values);
  const projected = clamp(projectForward(reg, 5, values.length), lo, hi);
  return {
    id, group, label, values, unit, higherIsBetter,
    current: values[values.length - 1] ?? 0,
    projected,
    slope: reg.slope,
    fit: Math.round(reg.r2 * 100),
    word: trendWord(reg.slope, higherIsBetter),
  };
}

function poseHeadline(json: SessionJson | null): string {
  const overall = num(json?.overall);
  if (overall != null) return `${Math.round(overall)}/100`;
  const balance = num(json?.balance);
  if (balance != null) return `Balance ${Math.round(balance)}`;
  const lift = num(json?.bat_lift);
  if (lift != null) return `Bat lift ${Math.round(lift)}`;
  return 'Technique';
}

function ballHeadline(json: SessionJson | null): string {
  const speed = num(json?.speed_kph);
  return speed != null ? `${speed.toFixed(1)} km/h` : 'Ball track';
}

/** `rows` in any order. Development reads them oldest first. */
export function summariseDevelopment(rows: AnalysisRow[]): DevelopmentReport {
  const sessions = [...rows].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const ball = sessions.filter((s) => s.analysis_type === 'ball');
  const pose = sessions.filter((s) => s.analysis_type === 'pose');

  const speeds = ball.map((s) => num(s.result_json?.speed_kph)).filter((v): v is number => v != null);
  const swings = ball.map((s) => num(s.result_json?.swing_px)).filter((v): v is number => v != null).map((v) => Math.abs(v));
  const overall = pose.map((s) => num(s.result_json?.overall)).filter((v): v is number => v != null);

  const poseSeries: Record<string, { label: string; values: number[] }> = {};
  const poseOrder: string[] = [];
  for (const s of pose) {
    for (const m of s.result_json?.metrics ?? []) {
      if (!m.key || typeof m.score !== 'number') continue;
      if (!poseSeries[m.key]) {
        poseSeries[m.key] = { label: m.label || m.key, values: [] };
        poseOrder.push(m.key);
      }
      poseSeries[m.key].values.push(m.score);
    }
  }

  const metrics = [
    metricOf('speed', 'bowling', 'Delivery speed', speeds, ' km/h', true, 0, 300),
    metricOf('swing', 'bowling', 'Swing', swings, ' px', true, 0, 500),
    metricOf('overall', 'technique', 'Overall technique', overall, '/100', true, 0, 100),
    ...poseOrder.map((key) => {
      const series = poseSeries[key];
      return metricOf(`pose-${key}`, 'technique', series.label, series.values, '/100', true, 0, 100);
    }),
  ].filter((m): m is DevMetric => m != null);

  const note = (list: AnalysisRow[]) => { for (const row of [...list].reverse()) { const n = shortNote(row); if (n) return n; } return null; };

  const timeline: DevSession[] = [...sessions].reverse().slice(0, 10).map((s) => ({
    id: s.id,
    at: s.created_at,
    kind: s.analysis_type,
    summary: s.analysis_type === 'ball' ? ballHeadline(s.result_json) : poseHeadline(s.result_json),
  }));

  return {
    sessionCount: sessions.length,
    ballCount: ball.length,
    poseCount: pose.length,
    ballGap: ball.length > 0 && !metrics.some((m) => m.group === 'bowling') ? Math.max(1, 2 - ball.length) : 0,
    poseGap: pose.length > 0 && !metrics.some((m) => m.group === 'technique') ? Math.max(1, 2 - pose.length) : 0,
    ballNote: note(ball),
    poseNote: note(pose),
    metrics,
    timeline,
  };
}

const delta = (values: number[]): number | null => (values.length >= 2 ? values[values.length - 1] - values[0] : null);

/**
 * `rows` in any order. My Progress lists newest first and charts oldest first.
 * Balls that share a session_id are one session; a ball with none is a one-ball session.
 */
export function summariseProgress(rows: AnalysisRow[], info: Map<string, SessionInfo> = new Map()): ProgressReport {
  const sessions = [...rows].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const ball = sessions.filter((s) => s.analysis_type === 'ball');
  const pose = sessions.filter((s) => s.analysis_type === 'pose');
  const marks = pose.map((s) => num(s.result_json?.overall)).filter((v): v is number => v != null);
  const speeds = ball.map((s) => num(s.result_json?.speed_kph)).filter((v): v is number => v != null);

  const groups = new Map<string, AnalysisRow[]>();
  const order: Array<{ key: string; at: string }> = [];
  for (const row of sessions) {
    const key = row.session_id ?? `r-${row.id}`;
    if (!groups.has(key)) { groups.set(key, []); order.push({ key, at: row.created_at }); }
    groups.get(key)!.push(row);
  }

  const listed: ProgressSession[] = order.map(({ key, at }) => {
    const list = groups.get(key)!;
    const single = list.length === 1 && !list[0].session_id;
    const stats = sessionStats(list.map(ballOf));
    const last = list[list.length - 1];
    const report = info.get(key)?.report_json;
    const reportLines = report && typeof report.wentWell === 'string' && typeof report.mainFix === 'string' ? twoLines({ wentWell: report.wentWell, oneFix: report.mainFix, nextDrill: '-' }) : null;
    const kind: 'ball' | 'pose' = list.every((r) => r.analysis_type === 'ball') ? 'ball' : 'pose';
    return {
      id: single ? list[0].id : key,
      param: key,
      at: info.get(key)?.started_at ?? at,
      kind,
      headline: kind === 'ball' ? ballHeadline(last.result_json) : stats.avgMark != null ? `${stats.avgMark}/100` : poseHeadline(last.result_json),
      note: reportLines ?? [...list].reverse().map(shortNote).find((n) => n) ?? null,
      ballCount: list.length,
      avgMark: kind === 'ball' ? null : stats.avgMark,
    };
  });

  return {
    count: listed.length,
    ballCount: ball.length,
    poseCount: pose.length,
    marks: marks.slice(-CHART_POINTS),
    speeds: speeds.slice(-CHART_POINTS),
    markDelta: delta(marks),
    speedDelta: delta(speeds),
    sessions: listed.reverse(),
  };
}
