/**
 * Action change: compare a bowler's new clip with their own baseline action.
 *
 * Input is the 3D pose output of the technique view (33 MediaPipe world landmarks per frame, metres,
 * hip-centred, y up, one entry per native frame, plus the per-frame quality string and the coverage score).
 * The shapes below match that output but nothing is imported from it, so this module stands alone.
 *
 * Everything here is an estimate from one phone video. It is not a lab measurement and not a diagnosis.
 */

export type Vec3 = [number, number, number];
/** 33 MediaPipe pose landmarks, metres, hip-centred, y up. */
export type PoseFrame = Vec3[];
export type Hand = 'right' | 'left';

/** Hip position on screen, used only to estimate how fast the bowler runs in. Pixels. */
export type HipTrack = {
  hip: { x: number; y: number }[];
  /** Hip-centre to shoulder-centre length on screen, per frame, in pixels. Gives metres per pixel. */
  trunkPx: number[];
  /** The phone did not pan or zoom. Without this the run-up speed is not worked out. */
  steadyCamera: boolean;
};

/** The release speed estimate from ball tracking, with its range. */
export type SpeedInput = { kph: number; low: number; high: number; confidence: 'high' | 'medium' | 'low' | 'none' };

export type PoseClip = {
  hand: Hand;
  /** Seconds from the start of the clip, one per frame. */
  times: number[];
  frames: PoseFrame[];
  /** One code per frame: m measured, l low confidence (kept, flagged), f filled by interpolation (not measured). */
  quality?: string | null;
  /** Share of the action the model saw, 0 to 1. */
  coverage?: number | null;
  sourceFps?: number | null;
  hipTrack?: HipTrack | null;
  speed?: SpeedInput | null;
};

export const PHASES = ['runUp', 'gather', 'backFootContact', 'frontFootContact', 'release', 'followThrough'] as const;
export type Phase = (typeof PHASES)[number];

export const PHASE_LABELS: Record<Phase, string> = {
  runUp: 'Run-up',
  gather: 'Gather',
  backFootContact: 'Back-foot contact',
  frontFootContact: 'Front-foot contact',
  release: 'Release',
  followThrough: 'Follow-through',
};

export const FEATURES = ['armWidth', 'frontKnee', 'trunkSideBend', 'shoulderHipSeparation', 'wristHeight'] as const;
export type Feature = (typeof FEATURES)[number];

export const METRIC_IDS = [
  'runUpArmWidth',
  'hipShoulderSeparation',
  'counterRotation',
  'frontKneeAtFootContact',
  'frontKneeAtRelease',
  'trunkSideBendAtRelease',
  'releaseHeight',
  'approachSpeed',
  'releaseSpeed',
] as const;
export type MetricId = (typeof METRIC_IDS)[number];

export type KeyFrames = { backFootContact: number; frontFootContact: number; release: number };

/** One measured number for a clip: its value, how far to trust it (a one-sigma error) and how much of its window was measured. */
export type MetricValue = { value: number; noise: number; share: number; frame: number; time?: number };

export type PhaseProfile = { from: number; to: number; features: Partial<Record<Feature, number | null>> };

/** What is kept of a clip. The pose frames themselves are not stored. */
export type ClipSummary = {
  version: 1;
  hand: Hand;
  fps: number;
  coverage: number;
  keyFrames: KeyFrames;
  keyTimes: KeyFrames;
  phases: Record<Phase, PhaseProfile>;
  metrics: Partial<Record<MetricId, MetricValue>>;
  /** Why a metric could not be worked out for this clip. */
  unmeasured: Partial<Record<MetricId, string>>;
};

export type SummarisedClip = { ok: true; summary: ClipSummary } | { ok: false; reason: string };

export const MIN_COVERAGE = 0.7;
export const MIN_FPS = 20;
export const BASELINE_MIN_CLIPS = 3;
export const BASELINE_MAX_CLIPS = 5;

export const ESTIMATE_NOTE = 'Estimate from phone video, not a lab measurement.';
