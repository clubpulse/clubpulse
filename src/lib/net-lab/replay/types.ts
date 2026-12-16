// Net Lab real-clip replay: the shapes shared by the geometry, the gates, the on-device ball reader and the screen.
// Everything is in the video's own picture: x and y run 0 to 1 across and down the frame, and t is seconds into the clip.
// Nothing here is a model of a person. A figure is never drawn; only what was read from this ball's own clip.
import type { Landmark } from '@/lib/analysis/pose-metrics';

export type Pt = { x: number; y: number };

/** One detected ball position. `conf` is 0 to 1 from the tracker; below the ball gate the line is dotted. */
export type BallSample = { t: number; x: number; y: number; conf: number };

/** Moments in the clip. A moment the tracker did not find is null, never guessed. */
export type ReplayEvents = {
  releaseT: number | null; bounceT: number | null; impactT: number | null;
  /** 'ball' when impact is the ball touching a measured bat; 'estimated' when it is worked out from the body and the ball's turn. */
  impactKind?: 'ball' | 'estimated';
};

/** The body for one sampled moment of the clip, in the 33-point layout the bat and measures read. It comes from the keypoints the tracker service stored (RTMPose, 17 points); points it cannot give have visibility 0. */
export type PoseSample = { t: number; lm: Landmark[] };

export type ReplayView = 'side' | 'front';

/** What is read from one ball's clip. Cached per ball, so opening it again is instant. */
export type ReplayAnalysis = {
  /** Bump it when the reading changes, so an old cache entry is not trusted. */
  version: number;
  fps: number;
  duration: number;
  width: number;
  height: number;
  ball: BallSample[];
  events: ReplayEvents;
  pose: PoseSample[];
  /** Which way the camera looks at the batter, from the stance. */
  view: { view: ReplayView; confident: boolean } | null;
  /** Where the ball reading came from: this device, or the tracker service. */
  source: 'device' | 'tracker';
  /** The ball's path in metres on the pitch, when the tracker gave one. The pitch panel falls back to an estimate. */
  world: PitchSample[] | null;
};

/** Ground frame in metres: x across the pitch (off side positive), z along it from the bowler's stumps, y up. */
export type PitchSample = { t: number; x: number; y: number; z: number };

// 2: the body is no longer read on the device, so a version 1 entry (which holds an on-device pose) is not trusted.
export const REPLAY_VERSION = 2;
export const REPLAY_SPEEDS = [0.25, 0.5, 1] as const;
export type ReplaySpeed = (typeof REPLAY_SPEEDS)[number];

export type OverlayKey = 'ball' | 'bat' | 'body';
export const OVERLAY_KEYS: readonly OverlayKey[] = ['ball', 'bat', 'body'];
export const OVERLAY_LABEL: Record<OverlayKey, string> = { ball: 'Ball path', bat: 'Bat path', body: 'Body' };
