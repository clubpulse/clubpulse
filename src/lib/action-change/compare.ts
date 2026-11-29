import type { Baseline } from './baseline';
import { summariseClip } from './metrics';
import { MIN_CHANGE } from './metrics';
import { ESTIMATE_NOTE, METRIC_IDS, PHASE_LABELS, type ClipSummary, type MetricId, type Phase, type PoseClip } from './types';

/** How many baseline spreads away a new value must be before it can count as a change. */
export const SPREAD_MULTIPLE = 2.5;
/** How many times its own measurement error a change must be. */
export const NOISE_MULTIPLE = 2;
/** The load note fires when shoulder counter-rotation is over this many degrees (a mixed action). */
export const MIXED_ACTION_DEGREES = 30;
export const MAX_FINDINGS = 3;

export type FrameLink = { label: string; source: 'clip' | 'baseline'; clipId?: string; frame: number; time: number };

export type Finding = {
  metric: MetricId;
  direction: 'up' | 'down';
  title: string;
  detail: string;
  value: number;
  baseline: number;
  change: number;
  unit: string;
  /** How far past the threshold the change is: 1 is only just over. */
  effect: number;
  confidence: 'high' | 'medium';
  frames: FrameLink[];
};

export type LoadNote = { text: string; reasons: MetricId[] };

export type ActionChangeResult =
  | { status: 'skipped'; reason: string; findings: []; loadNote: null }
  | {
      status: 'compared';
      findings: Finding[];
      loadNote: LoadNote | null;
      /** How many measures were compared. */
      checked: number;
      notChecked: { metric: MetricId; label: string; reason: string }[];
      baselineClips: number;
      coverage: number;
      note: string;
    };

export const METRIC_LABELS: Record<MetricId, string> = {
  runUpArmWidth: 'Arm width in the run-up',
  hipShoulderSeparation: 'Hip-shoulder separation at back-foot contact',
  counterRotation: 'Shoulder counter-rotation',
  frontKneeAtFootContact: 'Front knee at front-foot contact',
  frontKneeAtRelease: 'Front knee at release',
  trunkSideBendAtRelease: 'Trunk side-bend at release',
  releaseHeight: 'Release height',
  approachSpeed: 'Run-up speed',
  releaseSpeed: 'Release speed',
};

const WEIGHT: Record<MetricId, number> = {
  runUpArmWidth: 1, hipShoulderSeparation: 1, counterRotation: 1.3, frontKneeAtFootContact: 1, frontKneeAtRelease: 1,
  trunkSideBendAtRelease: 1.3, releaseHeight: 1, approachSpeed: 1, releaseSpeed: 1.1,
};

const PHASE_OF: Record<MetricId, Phase> = {
  runUpArmWidth: 'runUp', hipShoulderSeparation: 'backFootContact', counterRotation: 'backFootContact',
  frontKneeAtFootContact: 'frontFootContact', frontKneeAtRelease: 'release', trunkSideBendAtRelease: 'release',
  releaseHeight: 'release', approachSpeed: 'runUp', releaseSpeed: 'release',
};

const deg = (v: number) => `${Math.round(v)}°`;

type Copy = { up: string; down: string; unit: string; detail: (value: number, base: number, change: number) => string };
const COPY: Record<MetricId, Copy> = {
  runUpArmWidth: {
    up: 'Arms wider in your run-up than your baseline', down: 'Arms tighter in your run-up than your baseline', unit: '',
    detail: (v, b, c) => `Your wrists sit about ${Math.round((Math.abs(c) / Math.max(b, 0.01)) * 100)}% ${c > 0 ? 'further from' : 'closer to'} your body line than usual.`,
  },
  hipShoulderSeparation: {
    up: 'More twist between hips and shoulders at back-foot contact', down: 'Less twist between hips and shoulders at back-foot contact', unit: '°',
    detail: (v, b) => `${deg(v)} apart in this clip, ${deg(b)} in your baseline.`,
  },
  counterRotation: {
    up: 'Shoulders wind back further after back-foot contact', down: 'Shoulders wind back less after back-foot contact', unit: '°',
    detail: (v, b) => `${deg(v)} of extra turn in this clip, ${deg(b)} in your baseline.`,
  },
  frontKneeAtFootContact: {
    up: 'Front leg straighter as the front foot lands', down: 'Front knee more bent as the front foot lands', unit: '°',
    detail: (v, b) => `Knee angle ${deg(v)} in this clip, ${deg(b)} in your baseline (180° is straight).`,
  },
  frontKneeAtRelease: {
    up: 'Front leg braced straighter at release', down: 'Front knee more bent at release', unit: '°',
    detail: (v, b) => `Knee angle ${deg(v)} in this clip, ${deg(b)} in your baseline (180° is straight).`,
  },
  trunkSideBendAtRelease: {
    up: 'More side-bend at release', down: 'Less side-bend at release', unit: '°',
    detail: (v, b) => `Leaning ${deg(v)} away from the bowling arm in this clip, ${deg(b)} in your baseline.`,
  },
  releaseHeight: {
    up: 'Releasing the ball higher than your baseline', down: 'Releasing the ball lower than your baseline', unit: 'm',
    detail: (v, b, c) => `About ${Math.round(Math.abs(c) * 100)} cm ${c > 0 ? 'higher' : 'lower'} than usual (${v.toFixed(2)} m against ${b.toFixed(2)} m).`,
  },
  approachSpeed: {
    up: 'Faster run-up than your baseline', down: 'Slower run-up than your baseline', unit: 'm/s',
    detail: (v, b) => `${v.toFixed(1)} m/s in this clip, ${b.toFixed(1)} m/s in your baseline.`,
  },
  releaseSpeed: {
    up: '', down: '', unit: 'kph',
    detail: (v, b) => `${Math.round(v)} kph in this clip, ${Math.round(b)} kph on average in your baseline. Both are estimates with a range.`,
  },
};

function titleFor(metric: MetricId, direction: 'up' | 'down', change: number): string {
  if (metric === 'releaseSpeed') return `Release speed ${direction === 'up' ? 'up' : 'down'} ~${Math.round(Math.abs(change))} kph`;
  return COPY[metric][direction];
}

const COACH_LINE = 'It is worth checking with a coach. This is an estimate from phone video, not a diagnosis.';

function loadNote(reasons: MetricId[], summary: ClipSummary, baseline: Baseline): LoadNote | null {
  if (reasons.length === 0) return null;
  const parts: string[] = [];
  if (reasons.includes('counterRotation')) {
    const now = summary.metrics.counterRotation?.value ?? 0;
    const before = baseline.metrics.counterRotation?.mean ?? 0;
    parts.push(`Your shoulders now wind back about ${deg(now)} after back-foot contact, against ${deg(before)} in your baseline. A more mixed action, with more than ${MIXED_ACTION_DEGREES}° of that turn, puts extra load through the lower back.`);
  }
  if (reasons.includes('trunkSideBendAtRelease')) {
    const now = summary.metrics.trunkSideBendAtRelease?.value ?? 0;
    const before = baseline.metrics.trunkSideBendAtRelease?.mean ?? 0;
    parts.push(`You are bending about ${deg(now)} to the side at release, against ${deg(before)} in your baseline. More side-bend at release is often linked with extra load on the lower back.`);
  }
  return { text: `${parts.join(' ')} ${COACH_LINE}`, reasons };
}

/** Compares a summarised clip with the baseline. A change is reported only when it clears the baseline spread, the clip's own measurement error and a minimum size. */
export function compareSummary(summary: ClipSummary, baseline: Baseline): ActionChangeResult {
  if (summary.hand !== baseline.hand) {
    return { status: 'skipped', reason: 'This clip is bowled with a different arm from your baseline.', findings: [], loadNote: null };
  }
  const candidates: Finding[] = [];
  const notChecked: { metric: MetricId; label: string; reason: string }[] = [];
  let checked = 0;

  for (const id of METRIC_IDS) {
    const now = summary.metrics[id];
    const base = baseline.metrics[id];
    if (!base) { notChecked.push({ metric: id, label: METRIC_LABELS[id], reason: baseline.skipped[id] ?? 'Not in your baseline.' }); continue; }
    if (!now) { notChecked.push({ metric: id, label: METRIC_LABELS[id], reason: summary.unmeasured[id] ?? 'Not measured in this clip.' }); continue; }
    checked++;
    const change = now.value - base.mean;
    const spread = Math.max(base.sd, base.noise);
    const errorOfChange = Math.hypot(now.noise, base.noise / Math.sqrt(base.n));
    const threshold = Math.max(SPREAD_MULTIPLE * spread, NOISE_MULTIPLE * errorOfChange, MIN_CHANGE[id]);
    const outside = now.value < base.min || now.value > base.max;
    if (!outside || Math.abs(change) <= threshold) continue;

    const direction = change > 0 ? 'up' : 'down';
    const effect = Math.abs(change) / threshold;
    const frames: FrameLink[] = [{ label: `Your clip: ${PHASE_LABELS[PHASE_OF[id]].toLowerCase()}`, source: 'clip', frame: now.frame, time: now.time ?? 0 }];
    const ref = baseline.reference[id];
    if (ref) frames.push({ label: 'Your baseline, same moment', source: 'baseline', clipId: ref.clipId, frame: ref.frame, time: ref.time });
    candidates.push({
      metric: id,
      direction,
      title: titleFor(id, direction, change),
      detail: COPY[id].detail(now.value, base.mean, change),
      value: now.value,
      baseline: base.mean,
      change,
      unit: COPY[id].unit,
      effect,
      confidence: effect >= 1.5 && now.share >= 0.8 ? 'high' : 'medium',
      frames,
    });
  }

  const reasons: MetricId[] = [];
  const counter = candidates.find((f) => f.metric === 'counterRotation');
  if (counter && counter.direction === 'up' && counter.value > MIXED_ACTION_DEGREES) reasons.push('counterRotation');
  const bend = candidates.find((f) => f.metric === 'trunkSideBendAtRelease');
  if (bend && bend.direction === 'up') reasons.push('trunkSideBendAtRelease');

  const ranked = [...candidates].sort((a, b) => b.effect * WEIGHT[b.metric] - a.effect * WEIGHT[a.metric]);
  let findings = ranked.slice(0, MAX_FINDINGS);
  // A change behind the load note is always shown, so the note never points at something the card does not say.
  for (const reason of reasons) {
    if (!findings.some((f) => f.metric === reason)) {
      const extra = ranked.find((f) => f.metric === reason);
      if (extra) findings = [...findings.slice(0, MAX_FINDINGS - 1), extra];
    }
  }

  return {
    status: 'compared',
    findings,
    loadNote: loadNote(reasons, summary, baseline),
    checked,
    notChecked,
    baselineClips: baseline.clipCount,
    coverage: summary.coverage,
    note: ESTIMATE_NOTE,
  };
}

/** Summarises a new clip and compares it with the baseline. Low coverage, or a clip that cannot be read, is skipped, never compared. */
export function compareClip(clip: PoseClip, baseline: Baseline): ActionChangeResult {
  const summarised = summariseClip(clip);
  if (!summarised.ok) return { status: 'skipped', reason: summarised.reason, findings: [], loadNote: null };
  return compareSummary(summarised.summary, baseline);
}
