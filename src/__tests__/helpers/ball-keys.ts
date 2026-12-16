// Key poses for three balls from one session, as a pose model would read them from a camera behind the bowler (a right-hander faces the picture's left).
// Hand-made for tests and screenshots; no real clip or pose model was available. Frames are at 60 fps: release 10, then stance, backlift, impact, finish.
import { KEY_NAMES, KEY_STAGES, type KeyName, type KeyPoint, type KeyPose, type KeyStage } from '@/lib/net-lab/contest/bodyspec';

type Pts = Partial<Record<KeyName, [number, number]>>;
// a slight crouch, side-on, hands low and in front, bat resting down toward the toes
export const STANCE: Record<KeyName, [number, number]> = {
  nose: [0.5, 0.22], leftShoulder: [0.488, 0.32], rightShoulder: [0.512, 0.32], leftElbow: [0.47, 0.43], rightElbow: [0.49, 0.44], leftWrist: [0.46, 0.55], rightWrist: [0.47, 0.57],
  leftHip: [0.49, 0.56], rightHip: [0.51, 0.56], leftKnee: [0.46, 0.74], rightKnee: [0.48, 0.74], leftAnkle: [0.49, 0.94], rightAnkle: [0.51, 0.94],
};
const BACKLIFT: Pts = { leftWrist: [0.54, 0.26], rightWrist: [0.55, 0.3], leftElbow: [0.5, 0.37], rightElbow: [0.52, 0.4] };

const SETS: Record<'drive' | 'leave' | 'block', Partial<Record<KeyStage, Pts>>> = {
  // a front-foot drive seen from behind the bowler: the stride is toward the lens (the front ankle lands lower in the picture), the hips sink and the head
  // stays over the line, the hands come through low in front of the body and finish high
  drive: {
    backlift: BACKLIFT,
    impact: {
      nose: [0.47, 0.3], leftShoulder: [0.462, 0.39], rightShoulder: [0.518, 0.39], leftElbow: [0.45, 0.5], rightElbow: [0.48, 0.52], leftWrist: [0.44, 0.65], rightWrist: [0.455, 0.67],
      leftHip: [0.485, 0.64], rightHip: [0.515, 0.64], leftKnee: [0.47, 0.8], rightKnee: [0.52, 0.8], leftAnkle: [0.465, 0.975], rightAnkle: [0.53, 0.94],
    },
    finish: {
      nose: [0.46, 0.3], leftShoulder: [0.455, 0.385], rightShoulder: [0.515, 0.385], leftElbow: [0.43, 0.36], rightElbow: [0.46, 0.38], leftWrist: [0.4, 0.27], rightWrist: [0.43, 0.3],
      leftHip: [0.485, 0.64], rightHip: [0.515, 0.64], leftKnee: [0.47, 0.8], rightKnee: [0.52, 0.8], leftAnkle: [0.465, 0.975], rightAnkle: [0.53, 0.94],
    },
  },
  // a leave: no stride, upright and still, the bat lifted high out of the way
  leave: {
    backlift: { leftWrist: [0.52, 0.2], rightWrist: [0.53, 0.24], leftElbow: [0.5, 0.33], rightElbow: [0.51, 0.35] },
    impact: { nose: [0.5, 0.2], leftWrist: [0.5, 0.1], rightWrist: [0.52, 0.14], leftElbow: [0.49, 0.24], rightElbow: [0.51, 0.27], leftKnee: [0.47, 0.75], rightKnee: [0.49, 0.75] },
    finish: { nose: [0.5, 0.2], leftWrist: [0.5, 0.1], rightWrist: [0.52, 0.14], leftElbow: [0.49, 0.24], rightElbow: [0.51, 0.27], leftKnee: [0.47, 0.75], rightKnee: [0.49, 0.75] },
  },
  // a forward defensive: a short stride, head over the ball, soft hands close to the body, the bat straight down in front of the front pad
  block: {
    backlift: { leftWrist: [0.5, 0.36], rightWrist: [0.51, 0.4], leftElbow: [0.48, 0.42], rightElbow: [0.5, 0.45] },
    impact: {
      nose: [0.49, 0.29], leftShoulder: [0.478, 0.375], rightShoulder: [0.514, 0.375], leftElbow: [0.47, 0.49], rightElbow: [0.49, 0.5], leftWrist: [0.47, 0.62], rightWrist: [0.48, 0.64],
      leftHip: [0.49, 0.62], rightHip: [0.51, 0.62], leftKnee: [0.47, 0.78], rightKnee: [0.5, 0.79], leftAnkle: [0.49, 0.96], rightAnkle: [0.51, 0.945],
    },
    finish: {
      nose: [0.49, 0.29], leftShoulder: [0.478, 0.375], rightShoulder: [0.514, 0.375], leftElbow: [0.47, 0.49], rightElbow: [0.49, 0.5], leftWrist: [0.47, 0.62], rightWrist: [0.48, 0.64],
      leftHip: [0.49, 0.62], rightHip: [0.51, 0.62], leftKnee: [0.47, 0.78], rightKnee: [0.5, 0.79], leftAnkle: [0.49, 0.96], rightAnkle: [0.51, 0.945],
    },
  },
};

const pose = (over: Pts, conf = 0.9): Record<KeyName, KeyPoint> => Object.fromEntries(KEY_NAMES.map((k) => [k, { x: (over[k] ?? STANCE[k])[0], y: (over[k] ?? STANCE[k])[1], c: conf }])) as Record<KeyName, KeyPoint>;

export type BallKind = 'drive' | 'leave' | 'block';
export const ballKeys = (kind: BallKind, frames = [0, 14, 30, 48], releaseFrame: number | null = 10): KeyPose => ({
  fps: 60, aspect: 0.5625, releaseFrame,
  stages: KEY_STAGES.map((stage, i) => ({ stage, frame: frames[i], pts: pose(stage === 'stance' ? {} : SETS[kind][stage] ?? {}) })),
});
