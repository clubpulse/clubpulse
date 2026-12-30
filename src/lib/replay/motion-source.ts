// Pure. The playback contract between a motion source and the replay viewer. The viewer reads a `MotionClip` and never
// names a pose-estimation implementation, so a source can be swapped without changing playback. Presentation only: this
// does not analyse, measure or score anything, and it is not where the analytical engine reads its data.
//
// Only one source is active: the existing 33-point pose (`pose33Clip`). A future source (for example direct body
// reconstruction) would implement the same shape; see docs/design-v7-clean/GVHMR_INTEGRATION_PLAN.md. No such source exists here.

import { figureSequence, type Hand, type Pose } from './figure';
import type { P3, V3 } from './ground';
import type { ReplayData } from './clip';

/** Coordinates every `MotionClip` is delivered in, whatever the source used internally. */
export const PLAYER_FRAME = {
  units: 'metres',
  up: '+y',
  forward: '+z towards the bowler',
  origin: 'hips over the popping crease, feet on y = 0',
  handedness: 'right-handed axes (x, y, z)',
} as const;

export type Quat = { x: number; y: number; z: number; w: number };

/** Named joint layouts a clip can use. `joints[i]` means what the layout says index i means. */
export type JointLayout = 'pose33';

export type MotionFrame = {
  /** Seconds from the start of the clip. Strictly increasing. */
  t: number;
  /** Joint positions in `PLAYER_FRAME`, one per layout joint. */
  joints: V3[];
  /** Optional local joint rotations in layout order. Absent when the source only knows positions. */
  rotations?: Quat[];
  /** Optional root translation and orientation in `PLAYER_FRAME`. */
  root?: { position: V3; orientation: Quat };
  /** Optional per-joint confidence, 0 to 1, in layout order. */
  confidence?: number[];
  /** True for a frame the source made up between measured ones. Measured frames are never flagged. */
  interpolated?: boolean;
};

export type MotionClip = {
  source: { id: string; label: string; version?: string };
  layout: JointLayout;
  hand: Hand;
  frames: MotionFrame[];
  /** Seconds the clip covers on the source's own clock, when it said. */
  duration: number;
  /** Frames per second when the source is regular, otherwise null. */
  fps: number | null;
  /** Optional body shape (for example height in metres, or a source's own shape vector). */
  bodyShape?: { heightM?: number; parameters?: number[] };
  /** Plain statements of what the clip does not tell you. Shown to reviewers, not invented per frame. */
  limitations: string[];
};

/** What the replay viewer needs from any source. */
export type MotionSource<Input> = {
  id: string;
  build: (input: Input) => MotionClip;
};

/** Seconds per frame the viewer has always assumed when a clip does not say how long it lasted. */
export const FALLBACK_FRAME_SECONDS = 0.16;

/** The playback length the viewer has always used: twice the clip's own length, held between 2 and 8 seconds. */
export const playbackSeconds = (clip: Pick<MotionClip, 'duration'>): number => Math.min(8, Math.max(2, clip.duration * 2));

/** The existing source: 33 body points per frame, in metres, as the analysis stores them. */
export const pose33Source: MotionSource<Pick<ReplayData, 'world' | 'hand' | 'span'>> = {
  id: 'pose33',
  build(data) {
    const poses: Pose[] = figureSequence(data.world as unknown as P3[][], { world: true, hand: data.hand });
    const n = poses.length;
    const duration = data.span ? data.span[1] - data.span[0] : n * FALLBACK_FRAME_SECONDS;
    const step = n > 1 ? duration / (n - 1) : 0;
    return {
      source: { id: 'pose33', label: 'Existing 33-point pose' },
      layout: 'pose33',
      hand: data.hand,
      frames: poses.map((joints, i) => ({ t: i * step, joints })),
      duration,
      fps: data.span && n > 1 && step > 0 ? 1 / step : null,
      limitations: [
        'Positions only: no joint rotations, root orientation or body shape.',
        'Depth is as measured by the analysis and may be flat for clips read with picture points only.',
        'No bat or ball is tracked by the source; the bat is placed from the forearms.',
      ],
    };
  },
};

export const pose33Clip = (data: Pick<ReplayData, 'world' | 'hand' | 'span'>): MotionClip => pose33Source.build(data);
