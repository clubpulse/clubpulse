// Progress after a session: this clip against the previous valid clip of the same kind, and the last five marks.
// Uses the same comparison rules as Analysis (sameKind, compareAnalyses, trendOver). No invented metrics.

import { compareAnalyses, describeKind, rebuild, sameKind, trendOver, type SavedAnalysis } from '@/lib/analysis/compare';
import { oneFixOf } from '@/lib/coach/simple-read';
import { dayLabel, fileSafe, plainReportText } from './text';
import type { ReportDoc, ReportStill } from './model';
import { STILLS_MISSING } from './stills';
import { measureOnStill } from './builders';
import { drillAction, endSentence, focusClause, gameOutcome, joinSentences } from './meaning';

export type ProgressClip = SavedAnalysis & {
  id: string;
  createdAt: string;
  sessionId?: string | null;
  oneFix?: string | null;
  coaching_paragraph?: string | null;
  result_json?: unknown;
};

export type SessionProgress = {
  kind: string;
  current: ProgressClip;
  previous: ProgressClip | null;
  comparison: ReturnType<typeof compareAnalyses> | null;
  clips: ProgressClip[];
  trend: ReturnType<typeof trendOver>;
  oneFix: string | null;
  compareEmpty: string | null;
  progressionEmpty: string | null;
};

const valid = (c: ProgressClip): boolean =>
  typeof c.mode === 'string' && typeof c.overall === 'number' && Array.isArray(c.metrics);

/** Newest first. A clip is valid when it has a mode, a mark and measures. */
export function sessionProgressOf(clipsNewestFirst: ProgressClip[], currentId?: string | null): SessionProgress | null {
  const validClips = clipsNewestFirst.filter(valid);
  if (!validClips.length) return null;
  const current = (currentId && validClips.find((c) => c.id === currentId)) || validClips[0];
  const same = validClips.filter((c) => sameKind(c, current));
  const currentIndex = same.findIndex((c) => c.id === current.id);
  const previous = currentIndex >= 0 ? same[currentIndex + 1] ?? null : same[1] ?? null;
  const lastFive = same.slice(0, 5);
  const rebuilt = rebuild(current);
  const comparison = previous ? compareAnalyses(rebuilt, previous) : null;
  const earlier = lastFive.slice(1);
  const trend = lastFive.length >= 3 ? trendOver(rebuilt, earlier) : null;
  const n = same.length;
  return {
    kind: describeKind(current),
    current,
    previous,
    comparison,
    clips: lastFive,
    trend,
    oneFix: current.oneFix ?? oneFixOf({ coaching_paragraph: current.coaching_paragraph, result_json: current.result_json ?? current }),
    compareEmpty: previous ? null : 'Film another session of this kind to compare.',
    progressionEmpty: n >= 5 ? null : `Film ${5 - n} more ${5 - n === 1 ? 'session' : 'sessions'} to see your 5-clip progression.`,
  };
}

function sessionIdOf(c: ProgressClip): string {
  return c.sessionId || c.createdAt.slice(0, 10);
}

function mean(values: number[]): number | null {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}

function stdev(values: number[]): number | null {
  if (values.length < 2) return null;
  const m = mean(values) as number;
  return Math.sqrt(values.reduce((s, v) => s + (v - m) ** 2, 0) / values.length);
}

export function sessionClipsOf(clipsNewestFirst: ProgressClip[], currentId?: string | null): { current: ProgressClip[]; previous: ProgressClip[] } | null {
  const validClips = clipsNewestFirst.filter(valid);
  if (!validClips.length) return null;
  const current = (currentId && validClips.find((c) => c.id === currentId)) || validClips[0];
  const sid = sessionIdOf(current);
  const currentSession = validClips.filter((c) => sessionIdOf(c) === sid && sameKind(c, current));
  const previousClip = validClips.find((c) => sessionIdOf(c) !== sid && sameKind(c, current));
  const previous = previousClip ? validClips.filter((c) => sessionIdOf(c) === sessionIdOf(previousClip) && sameKind(c, current)) : [];
  return { current: currentSession, previous };
}

export function sessionProgressReport(input: {
  playerName: string;
  progress: SessionProgress | null;
  empty?: string;
  previousStill?: ReportStill | null;
  currentStill?: ReportStill | null;
  thumbs?: Array<ReportStill | null>;
  sessionClips?: ProgressClip[];
  previousSessionClips?: ProgressClip[];
  bestStill?: ReportStill | null;
  worstStill?: ReportStill | null;
}): ReportDoc {
  const date = dayLabel(input.progress?.current.createdAt ?? new Date().toISOString());
  const name = plainReportText(input.playerName, 'Player');
  if (!input.progress) {
    return {
      kind: 'session-progress',
      title: 'Session progress',
      name,
      date,
      filename: `shiftup-session-progress-${fileSafe(name)}.pdf`,
      blocks: [
        { type: 'verdict', text: `${name}, there is no analysed session of this kind yet.` },
        { type: 'empty', text: input.empty ?? 'No analysed clip of this kind is saved yet.' },
        { type: 'heading', text: 'One action' },
        { type: 'para', text: 'Next session: film three balls of the same kind and check the one focus.' },
      ],
    };
  }
  const p = input.progress;
  const session = input.sessionClips?.length ? input.sessionClips : [p.current];
  const prev = input.previousSessionClips ?? [];
  const marks = session.map((c) => c.overall);
  const sessionMark = mean(marks);
  const lastMark = mean(prev.map((c) => c.overall));
  const spread = marks.length ? Math.max(...marks) - Math.min(...marks) : 0;
  const sd = stdev(marks);
  const verdict = sessionMark == null
    ? `${name}, this session could not be marked.`
    : lastMark == null
      ? `${name}, today's session Mark is ${sessionMark.toFixed(1)}. No earlier session.`
      : sessionMark > lastMark
        ? `${name}, today's session Mark is ${sessionMark.toFixed(1)}, up from ${lastMark.toFixed(1)} last session.`
        : sessionMark < lastMark
          ? `${name}, today's session Mark is ${sessionMark.toFixed(1)}, down from ${lastMark.toFixed(1)} last session.`
          : `${name}, today's session Mark is ${sessionMark.toFixed(1)}, level with last session.`;
  const focus = p.oneFix;
  const focusKey = focusMetricKey(session, focus);
  const counted = (clips: ProgressClip[], key: string | undefined) => clips.map((c) => c.metrics.find((m) => m.key === key && !m.excused)?.score).filter((v): v is number => typeof v === 'number');
  const firstFocus = counted(session, focusKey)[counted(session, focusKey).length - 1] ?? null;
  const lastFocus = counted(session, focusKey)[0] ?? null;
  const blocks: ReportDoc['blocks'] = [
    { type: 'verdict', text: verdict },
    { type: 'stat', label: 'Session Mark', value: sessionMark == null ? 'n/c' : sessionMark.toFixed(1), note: `${session.length} analysed ${session.length === 1 ? 'clip' : 'clips'}. Average of the session.` },
    { type: 'scale', mark: sessionMark, average: lastMark, last: lastMark, averageLabel: 'Last session', note: lastMark == null ? 'No earlier session. Shaded band is on target, 85 and above.' : 'Today against last session. Shaded band is on target, 85 and above.' },
    { type: 'heading', text: 'Did the focus improve' },
    { type: 'para', text: focus ?? 'No focus was set before this session.' },
    { type: 'para', text: firstFocus == null || lastFocus == null ? 'The focus was not counted on enough balls.' : `First counted reading ${Math.round(firstFocus)}. Last counted reading ${Math.round(lastFocus)}. Change ${Math.round(lastFocus - firstFocus)}. Session average ${Math.round(mean(counted(session, focusKey)) ?? 0)}.` },
    { type: 'heading', text: 'This session against last session' },
  ];
  const keys = [...new Set(session.flatMap((c) => c.metrics.map((m) => m.key)))];
  blocks.push({
    type: 'table',
    headers: ['Measure', 'Today', 'Last session', 'What this means'],
    rows: keys.map((key) => {
      const label = session.flatMap((c) => c.metrics).find((m) => m.key === key)?.label ?? key;
      const today = mean(counted(session, key));
      const last = mean(counted(prev, key));
      return [label, today == null ? 'n/c' : String(Math.round(today)), prev.length ? (last == null ? 'n/c' : String(Math.round(last))) : 'No earlier session', gameOutcomeSafe(key, label)];
    }),
  });
  blocks.push({ type: 'para', text: marks.length < 2 ? 'Consistency: only one Mark in this session, so spread and standard deviation are not a session pattern.' : `Consistency: spread ${Math.round(spread)} (highest minus lowest Mark). Standard deviation ${sd == null ? 'n/c' : sd.toFixed(1)}. ${spread <= 8 ? 'The Marks stayed close together.' : 'The Marks moved around more than a settled session.'}` });
  const todayBars = keys.map((key) => {
    const label = session.flatMap((c) => c.metrics).find((m) => m.key === key)?.label ?? key;
    const today = mean(counted(session, key));
    return today == null ? null : { label, value: Math.round(today) };
  }).filter((row): row is { label: string; value: number } => !!row);
  if (todayBars.length) {
    blocks.push({ type: 'heading', text: 'Session averages' });
    blocks.push({ type: 'bars', items: todayBars });
    blocks.push({ type: 'para', text: 'Each bar is the session average of counted readings. A missing bar means the measure was not counted.' });
  }
  const best = [...session].sort((a, b) => b.overall - a.overall)[0];
  const worst = [...session].sort((a, b) => a.overall - b.overall)[0];
  blocks.push({ type: 'heading', text: 'Best ball and worst ball' });
  const measureLine = (clip: ProgressClip) => clip.metrics.filter((m) => !m.excused).map((m) => `${m.label} ${Math.round(m.score)}`).join('. ') || 'No counted measures.';
  if (best && worst && worst.id !== best.id && input.bestStill?.jpeg && input.worstStill?.jpeg) {
    blocks.push({
      type: 'pair',
      left: { ...input.bestStill, label: `Best. Mark ${Math.round(best.overall)}`, measure: input.bestStill.measure ?? measureOnStill('Ball on bat', best.metrics) },
      right: { ...input.worstStill, label: `Worst. Mark ${Math.round(worst.overall)}`, measure: input.worstStill.measure ?? measureOnStill('Ball on bat', worst.metrics) },
      caption: joinSentences(`Best: ${focusClause(best.oneFix) || 'No One Fix saved'}`, measureLine(best), `Worst: ${focusClause(worst.oneFix) || 'No One Fix saved'}`, measureLine(worst)),
      empty: STILLS_MISSING,
      maxH: 210,
    });
    blocks.push({ type: 'para', text: `The difference is ${Math.round(best.overall - worst.overall)} Marks. The worst ball is the one to learn from.` });
  } else {
    if (best) {
      blocks.push({ type: 'para', text: joinSentences(`Best ball: Mark ${Math.round(best.overall)}`, focusClause(best.oneFix) || 'No One Fix saved', measureLine(best)) });
      if (input.bestStill?.jpeg) blocks.push({ type: 'stills', items: [input.bestStill], empty: STILLS_MISSING });
      else blocks.push({ type: 'empty', text: STILLS_MISSING });
    }
    if (worst && worst.id !== best?.id) {
      blocks.push({ type: 'para', text: joinSentences(`Worst ball: Mark ${Math.round(worst.overall)}`, focusClause(worst.oneFix) || 'No One Fix saved', measureLine(worst)) });
      if (input.worstStill?.jpeg) blocks.push({ type: 'stills', items: [input.worstStill], empty: STILLS_MISSING });
      else blocks.push({ type: 'empty', text: STILLS_MISSING });
      blocks.push({ type: 'para', text: `The difference is ${Math.round((best?.overall ?? 0) - worst.overall)} Marks. The worst ball is the one to learn from.` });
    }
  }
  blocks.push({ type: 'heading', text: 'Plan for next session' });
  blocks.push({ type: 'para', text: focus ? endSentence(focusClause(focus)) : 'Set one focus before the next session.' });
  blocks.push({ type: 'heading', text: 'One action' });
  blocks.push({ type: 'para', text: drillAction(focus, null) });
  return {
    kind: 'session-progress',
    title: 'Session progress',
    name,
    date,
    filename: `shiftup-session-progress-${fileSafe(name)}.pdf`,
    blocks,
  };
}

function gameOutcomeSafe(key: string, label: string): string {
  return gameOutcome(key, label);
}

function focusMetricKey(clips: ProgressClip[], fix: string | null): string | undefined {
  if (!fix) return clips[0]?.metrics.slice().sort((a, b) => a.score - b.score)[0]?.key;
  const named = clips.flatMap((c) => c.metrics).find((m) => !m.excused && (fix.toLowerCase().includes(m.label.toLowerCase()) || (m.key === 'headStability' && /head still/i.test(fix))));
  return named?.key ?? clips[0]?.metrics.slice().sort((a, b) => a.score - b.score)[0]?.key;
}
