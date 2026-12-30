// Progress after a session: this clip against the previous valid clip of the same kind, and the last five marks.
// Uses the same comparison rules as Analysis (sameKind, compareAnalyses, trendOver). No invented metrics.

import { compareAnalyses, describeKind, rebuild, sameKind, trendOver, type SavedAnalysis } from '@/lib/analysis/compare';
import { oneFixOf } from '@/lib/coach/simple-read';
import { dayLabel, fileSafe, plainReportText } from './text';
import type { ReportDoc, ReportStill } from './model';
import { STILLS_MISSING, keyPhaseFor, phaseLabel, stillsOf } from './stills';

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

export function sessionProgressReport(input: {
  playerName: string;
  progress: SessionProgress | null;
  empty?: string;
  previousStill?: ReportStill | null;
  currentStill?: ReportStill | null;
  thumbs?: Array<ReportStill | null>;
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
      blocks: [{ type: 'empty', text: input.empty ?? 'No analysed clip of this kind is saved yet.' }],
    };
  }
  const p = input.progress;
  const blocks: ReportDoc['blocks'] = [
    { type: 'para', text: p.kind },
    { type: 'stat', label: 'This session', value: String(Math.round(p.current.overall)), note: dayLabel(p.current.createdAt) },
  ];
  if (p.comparison) {
    blocks.push({ type: 'heading', text: 'Against the last session of this kind' });
    blocks.push({ type: 'para', text: p.comparison.headline });
    if (p.comparison.better.length) {
      blocks.push({ type: 'heading', text: 'What improved' });
      blocks.push({ type: 'list', items: p.comparison.better.map((c) => `${c.label}. ${c.text}`) });
    }
    if (p.comparison.worse.length) {
      blocks.push({ type: 'heading', text: 'What dropped' });
      blocks.push({ type: 'list', items: p.comparison.worse.map((c) => `${c.label}. ${c.text}`) });
    }
  } else if (p.compareEmpty) {
    blocks.push({ type: 'empty', text: p.compareEmpty });
  }
  if (p.oneFix) {
    blocks.push({ type: 'heading', text: 'One fix' });
    blocks.push({ type: 'para', text: p.oneFix });
  }
  const phase = phaseLabel(keyPhaseFor(p.current.mode), stillsOf(p.current.result_json)?.contactKind);
  blocks.push({ type: 'heading', text: `One Fix phase: ${phase}` });
  if (p.previous && input.previousStill?.jpeg && input.currentStill?.jpeg) {
    const change = p.comparison
      ? p.comparison.overallNow === p.comparison.overallBefore
        ? 'The mark held at this phase.'
        : p.comparison.overallNow > p.comparison.overallBefore
          ? `The mark rose from ${Math.round(p.comparison.overallBefore)} to ${Math.round(p.comparison.overallNow)}.`
          : `The mark fell from ${Math.round(p.comparison.overallBefore)} to ${Math.round(p.comparison.overallNow)}.`
      : 'Compare the same phase on both clips.';
    blocks.push({
      type: 'pair',
      left: { ...input.previousStill, label: `Previous. ${input.previousStill.label}` },
      right: { ...input.currentStill, label: `This session. ${input.currentStill.label}` },
      caption: `${change} ${p.oneFix ?? ''}`.trim(),
      empty: STILLS_MISSING,
    });
  } else {
    blocks.push({ type: 'empty', text: STILLS_MISSING });
  }
  blocks.push({ type: 'heading', text: 'Last five clips of this kind' });
  if (p.progressionEmpty) blocks.push({ type: 'empty', text: p.progressionEmpty });
  else {
    const oldestFirst = [...p.clips].reverse();
    blocks.push({ type: 'bars', items: oldestFirst.map((c, i) => ({ label: `${i + 1}. ${dayLabel(c.createdAt)}`, value: Math.round(c.overall) })) });
    const newestFirst = input.thumbs ?? [];
    const thumbs = oldestFirst.map((c, i) => newestFirst[p.clips.length - 1 - i] ?? { label: `${dayLabel(c.createdAt)} mark ${Math.round(c.overall)}`, jpeg: null });
    if (thumbs.some((t) => t.jpeg)) {
      blocks.push({ type: 'stills', compact: true, items: thumbs.map((t, i) => ({ ...t, label: `${i + 1}. ${t.label}` })), empty: STILLS_MISSING });
    } else {
      blocks.push({ type: 'empty', text: STILLS_MISSING });
    }
    if (p.trend) blocks.push({ type: 'para', text: p.trend.text });
  }
  return {
    kind: 'session-progress',
    title: 'Session progress',
    name,
    date,
    filename: `shiftup-session-progress-${fileSafe(name)}.pdf`,
    blocks,
  };
}
