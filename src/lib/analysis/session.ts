// Pure. A technique session is a set of balls (analysed clips or shots) with one report at the end.
// This file turns saved analysis rows into the numbers and the short report; the routes and pages only fetch and show.

import { z } from 'zod';
import { oneFixOf, savedRead } from '@/lib/coach/simple-read';

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const plain = (max: number) =>
  z.string().trim().min(1).refine((s) => words(s) <= max, { message: `at most ${max} words` })
    .refine((s) => !/[*_#`>[\]{}]|->|→|=>/.test(s), { message: 'plain text only' })
    .refine((s) => !/\d+\.\d+/.test(s), { message: 'no decimal measurements' });

type Row = { id: string; created_at: string; analysis_type?: string; result_json?: unknown; coaching_paragraph?: string | null };

export type Ball = {
  id: string;
  at: string;
  /** 0 to 100, null for a ball-track row or a row with no mark */
  mark: number | null;
  shot: string | null;
  /** Plain-English one fix, null when there is none */
  fix: string | null;
  /** Name of the weakest measure, null when unknown */
  weakest: string | null;
};

export type BallLine = { n: number; id: string; mark: number | null; fix: string | null; shot: string | null };

export type SessionStats = {
  ballCount: number;
  avgMark: number | null;
  bestMark: number | null;
  weakestMark: number | null;
  mostCommonFix: string | null;
};

export type SessionReport = {
  headline: string;
  wentWell: string;
  mainFix: string;
  nextSessionDrill: string;
  ballBreakdown: BallLine[];
  weakestMark: number | null;
  mostCommonFix: string | null;
  /** Average mark minus the previous session's average, null when there is no earlier session */
  deltaVsPrevious: number | null;
};

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

type Metric = { label?: unknown; score?: unknown; excused?: unknown };

/** The lowest-scoring measure of a row that counted, by name. */
export function weakestOf(json: unknown): string | null {
  const metrics = json && typeof json === 'object' ? (json as { metrics?: unknown }).metrics : null;
  if (!Array.isArray(metrics)) return null;
  let low: { label: string; score: number } | null = null;
  for (const m of metrics as Metric[]) {
    if (!m || m.excused === true || typeof m.label !== 'string' || typeof m.score !== 'number') continue;
    if (!low || m.score < low.score) low = { label: m.label, score: m.score };
  }
  return low?.label ?? null;
}

/** One saved row as a ball of a session. */
export function ballOf(row: Row): Ball {
  const json = row.result_json && typeof row.result_json === 'object' ? (row.result_json as { overall?: unknown; shotType?: unknown }) : null;
  const mark = row.analysis_type === 'ball' ? null : num(json?.overall);
  const weakest = weakestOf(row.result_json);
  const fix = oneFixOf(row) ?? (weakest ? `Work on your ${weakest.toLowerCase()}.` : null);
  return { id: row.id, at: row.created_at, mark: mark === null ? null : Math.round(mark), shot: typeof json?.shotType === 'string' ? json.shotType : null, fix, weakest };
}

export function sessionStats(balls: Ball[]): SessionStats {
  const marks = balls.map((b) => b.mark).filter((m): m is number => m !== null);
  const counts = new Map<string, number>();
  for (const b of balls) if (b.weakest) counts.set(b.weakest, (counts.get(b.weakest) ?? 0) + 1);
  let common: string | null = null;
  let top = 0;
  for (const [name, n] of counts) if (n > top) { common = name; top = n; }
  return {
    ballCount: balls.length,
    avgMark: marks.length ? Math.round(marks.reduce((a, b) => a + b, 0) / marks.length) : null,
    bestMark: marks.length ? Math.max(...marks) : null,
    weakestMark: marks.length ? Math.min(...marks) : null,
    mostCommonFix: common,
  };
}

export const deltaVsPrevious = (avg: number | null, previousAvg: number | null | undefined): number | null =>
  avg === null || previousAvg === null || previousAvg === undefined ? null : avg - previousAvg;

export function ballLines(balls: Ball[]): BallLine[] {
  return balls.map((b, i) => ({ n: i + 1, id: b.id, mark: b.mark, fix: b.fix, shot: b.shot }));
}

const label = (s?: string | null) => (s ?? '').replace(/[^A-Za-z' -]/g, '').trim().toLowerCase().split(/\s+/).slice(0, 4).join(' ');

/** The report when Coach AI sends nothing usable. Built from the numbers and measure names only. */
export function fallbackReport(stats: SessionStats, balls: Ball[], delta: number | null): SessionReport {
  const n = stats.ballCount;
  const common = label(stats.mostCommonFix);
  const best = balls.filter((b) => b.mark !== null).sort((a, b) => (b.mark ?? 0) - (a.mark ?? 0))[0];
  return {
    headline: n === 1 ? 'One ball in the book.' : `${n} balls in the book.`,
    wentWell: best?.mark != null ? `Your best ball was number ${balls.indexOf(best) + 1}. Aim to repeat it.` : 'You kept filming. That is what builds a clear picture.',
    mainFix: common ? `Most balls needed work on your ${common}.` : 'Pick one thing and keep it simple.',
    nextSessionDrill: 'Ten slow shadow reps before you start, then film again.',
    ballBreakdown: ballLines(balls),
    weakestMark: stats.weakestMark,
    mostCommonFix: stats.mostCommonFix,
    deltaVsPrevious: delta,
  };
}

/** Coach AI's part of the report. */
export const reportAiSchema = z.object({
  headline: plain(10),
  wentWell: plain(16),
  mainFix: plain(16),
  nextSessionDrill: plain(18),
});
export type ReportAi = z.infer<typeof reportAiSchema>;

export function parseReportAi(raw: unknown): ReportAi | null {
  let value = raw;
  if (typeof raw === 'string') {
    const text = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    try { value = JSON.parse(text); } catch { return null; }
  }
  const out = reportAiSchema.safeParse(value);
  return out.success ? out.data : null;
}

/** The request for the end-of-session report. JSON only. */
export function sessionReportPrompt(stats: SessionStats, balls: Ball[], delta: number | null, mode: string | null): string {
  const lines = balls.slice(0, 30).map((b, i) => `Ball ${i + 1}: mark ${b.mark ?? 'none'} out of 100${b.fix ? `, one fix: ${b.fix}` : ''}`).join('\n');
  return `You are a friendly cricket coach writing the end-of-session note for a grassroots ${mode === 'bowling' ? 'bowler' : 'batter'}.

${stats.ballCount} balls. Average mark ${stats.avgMark ?? 'none'} out of 100, best ${stats.bestMark ?? 'none'}.${delta === null ? '' : ` That is ${delta > 0 ? `${delta} up` : delta < 0 ? `${-delta} down` : 'level'} on their last session.`}
The measure most often weakest: ${stats.mostCommonFix ?? 'none stood out'}.
${lines}

Answer with ONLY a JSON object, no other text, with exactly these keys:
{"headline": at most 10 words, a calm summary of the session,
 "wentWell": one plain sentence, at most 16 words, what worked across the session,
 "mainFix": one plain sentence, at most 16 words, the one thing to focus on,
 "nextSessionDrill": one concrete drill, at most 18 words}

Rules: plain English a club player understands. Speak to them as "you". British spelling.
No decimals, no measurements, no jargon, no bullet points, no markdown.`;
}

export function composeReport(stats: SessionStats, balls: Ball[], delta: number | null, ai: ReportAi | null): SessionReport {
  const base = fallbackReport(stats, balls, delta);
  return ai ? { ...base, ...ai } : base;
}

/** Ids from the page address: a real session (uuid), or "r-<uuid>" for one older ball with no session. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function parseSessionParam(param: string): { kind: 'session' | 'ball'; id: string } | null {
  if (UUID.test(param)) return { kind: 'session', id: param };
  if (param.startsWith('r-') && UUID.test(param.slice(2))) return { kind: 'ball', id: param.slice(2) };
  return null;
}

/** Plain-English "what worked" for a single ball, for the one-ball view. */
export function ballWentWell(row: Row): string | null {
  const read = savedRead(row);
  return read ? read.wentWell : null;
}
