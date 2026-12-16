/** @jest-environment node */
// One ball, one motion: the batter's replay comes from THAT ball's clip, lines its release and impact up with the replay, holds planted feet still, and falls
// back to that ball's own keypoints (never a stock swing). Two balls from one session must come out visibly different.
import * as THREE from 'three';
import { bodyAt, clipTime, globalRotations, LEAD_IN, lockFeet } from '@/lib/net-lab/contest/body';
import { KEY_NAMES, KEY_STAGES, parseKeyPose, type KeyName, type KeyPoint, type KeyPose, type KeyStage } from '@/lib/net-lab/contest/bodyspec';
import { motionFromKeys } from '@/lib/net-lab/contest/keys';
import { parseBallStory } from '@/lib/net-lab/contest/ballstory';

type Pts = Partial<Record<KeyName, [number, number]>>;
const BASE: Record<KeyName, [number, number]> = {
  nose: [0.5, 0.2], leftShoulder: [0.46, 0.3], rightShoulder: [0.54, 0.3], leftElbow: [0.46, 0.42], rightElbow: [0.54, 0.42], leftWrist: [0.47, 0.52], rightWrist: [0.53, 0.52],
  leftHip: [0.47, 0.55], rightHip: [0.53, 0.55], leftKnee: [0.47, 0.75], rightKnee: [0.53, 0.75], leftAnkle: [0.47, 0.95], rightAnkle: [0.53, 0.95],
};
const pose = (over: Pts, conf = 0.9): Record<KeyName, KeyPoint> => Object.fromEntries(KEY_NAMES.map((k) => [k, { x: (over[k] ?? BASE[k])[0], y: (over[k] ?? BASE[k])[1], c: conf }])) as Record<KeyName, KeyPoint>;
const keys = (by: Partial<Record<KeyStage, Pts>>, frames = [0, 14, 30, 48], releaseFrame: number | null = 10): KeyPose => ({
  fps: 60, aspect: 0.5625, releaseFrame, stages: KEY_STAGES.map((stage, i) => ({ stage, frame: frames[i], pts: pose(by[stage] ?? {}) })),
});
// a front-foot drive: the front knee goes forward (toward the picture's left for a right-hander), hands go out low and through
const DRIVE: Partial<Record<KeyStage, Pts>> = {
  backlift: { leftWrist: [0.45, 0.2], rightWrist: [0.48, 0.24], leftElbow: [0.43, 0.3], rightElbow: [0.5, 0.34] },
  impact: { leftWrist: [0.3, 0.55], rightWrist: [0.33, 0.58], leftElbow: [0.4, 0.45], rightElbow: [0.42, 0.47], leftKnee: [0.4, 0.74], leftAnkle: [0.33, 0.95], leftHip: [0.37, 0.55], rightHip: [0.43, 0.55], leftShoulder: [0.42, 0.31], rightShoulder: [0.5, 0.31] },
  finish: { leftWrist: [0.28, 0.2], rightWrist: [0.3, 0.24], leftElbow: [0.36, 0.3], rightElbow: [0.38, 0.33] },
};
// a leave: the bat goes up and stays up, weight goes back
const LEAVE: Partial<Record<KeyStage, Pts>> = {
  backlift: { leftWrist: [0.46, 0.15], rightWrist: [0.5, 0.2], leftElbow: [0.45, 0.28], rightElbow: [0.52, 0.32] },
  impact: { leftWrist: [0.5, 0.12], rightWrist: [0.53, 0.17], leftElbow: [0.47, 0.25], rightElbow: [0.54, 0.28], rightKnee: [0.58, 0.76], rightAnkle: [0.6, 0.95] },
  finish: { leftWrist: [0.5, 0.12], rightWrist: [0.53, 0.17], leftElbow: [0.47, 0.25], rightElbow: [0.54, 0.28] },
};
const sw = (m: ReturnType<typeof motionFromKeys>, frame: number, joint: number, rest: THREE.Vector3) => rest.clone().applyQuaternion(globalRotations(m!, frame)[joint]);

describe('Foot lock', () => {
  const feet = (n: number, f: (i: number) => [number, number, number]) => Array.from({ length: n }, (_, i) => { const [x, y, z] = f(i); return new THREE.Vector3(x, y, z); });
  it('holds a planted foot where it landed: the body is shifted back by exactly the slide', () => {
    const n = 20, L = feet(n, (i) => [i * 0.004, 0, 0.2]), R = feet(n, (i) => [i * 0.004, 0.3, -0.2]);       // the left foot slides 4 mm a frame while down; the right is in the air
    const fix = lockFeet({ L, R }, 1 / 60);
    expect(fix.planted.L.every(Boolean)).toBe(true); expect(fix.planted.R.some(Boolean)).toBe(false);
    for (let i = 0; i < n; i++) { expect(L[i].x + fix.x[i]).toBeCloseTo(0, 6); expect(L[i].z + fix.z[i]).toBeCloseTo(0.2, 6); }
  });
  it('leaves a foot that is really moving alone, and never moves the body when nothing is planted', () => {
    const n = 20, L = feet(n, (i) => [i * 0.03, 0.2, 0]), R = feet(n, (i) => [i * 0.03, 0.25, 0]);
    const fix = lockFeet({ L, R }, 1 / 60);
    expect(fix.planted.L.some(Boolean)).toBe(false);
    expect(Math.max(...fix.x.map(Math.abs), ...fix.z.map(Math.abs))).toBe(0);
  });
  it('blends between plants so the body does not jump: stance, stride, new plant', () => {
    const n = 40, L = feet(n, (i) => [i < 15 ? 0 : i < 25 ? (i - 15) * 0.05 : 0.5, i < 15 || i >= 25 ? 0 : 0.15, 0]), R = feet(n, () => [-0.3, 0, 0]);
    const fix = lockFeet({ L, R }, 1 / 60);
    for (let i = 1; i < n; i++) expect(Math.abs(fix.x[i] - fix.x[i - 1])).toBeLessThan(0.1);
  });
});

describe('Key poses (the fallback)', () => {
  it('reads a complete set and refuses a broken one', () => {
    expect(parseKeyPose(keys(DRIVE))).not.toBeNull();
    expect(parseKeyPose({ ...keys(DRIVE), stages: keys(DRIVE).stages.slice(0, 3) })).toBeNull();                                     // a stage missing
    expect(parseKeyPose({ ...keys(DRIVE), stages: [...keys(DRIVE).stages].reverse() })).toBeNull();                                  // out of order
    expect(parseKeyPose({ ...keys(DRIVE), aspect: 0 })).toBeNull();
    const bad = keys(DRIVE); bad.stages[1].pts.leftWrist.x = Number.NaN; expect(parseKeyPose(bad)).toBeNull();
    const unsure = { ...keys(DRIVE), stages: keys(DRIVE).stages.map((s) => ({ ...s, pts: pose({}, 0.1) })) }; expect(parseKeyPose(unsure)).toBeNull();   // nothing seen: not a pose
  });
  it('builds a motion timed by that ball: its own release and impact frames', () => {
    const m = motionFromKeys(keys(DRIVE), 'RHB')!;
    expect(m.source).toBe('keypoints'); expect(m.impactFrame).toBe(30); expect(m.releaseFrame).toBe(10); expect(m.transl.length).toBe(49);
    expect(clipTime(m, 2.15, 2.15)).toBeCloseTo(30 / 60);
  });
  it('points the arms the way the picture shows them, for the hand: a right-hander faces the left of the picture', () => {
    const m = motionFromKeys(keys(DRIVE), 'RHB')!, l = motionFromKeys(keys(DRIVE), 'LHB')!;
    // at the impact the front forearm goes from (0.40, 0.45) to (0.30, 0.55): left and down in the picture
    const fwdR = sw(m, 30, 18, new THREE.Vector3(1, 0, 0)), fwdL = sw(l, 30, 18, new THREE.Vector3(1, 0, 0));
    expect(fwdR.z).toBeGreaterThan(0.4); expect(fwdR.y).toBeLessThan(-0.2);
    expect(fwdL.z).toBeLessThan(-0.4);                                                           // a left-hander faces the other way
  });
  it('is not a stock swing: an unsure limb uses its own hang, and a still ball stays still', () => {
    const still = motionFromKeys(keys({}), 'RHB')!;
    const a = bodyAt(still, 0.0).rot, b = bodyAt(still, 30 / 60).rot;
    for (let j = 0; j < 22; j++) expect(a[j].angleTo(b[j])).toBeLessThan(1e-6);
    expect(Math.max(...still.transl.map((t) => Math.abs(t[2])))).toBeLessThan(1e-9);
  });
  it('refuses key frames that cannot be a clip', () => {
    expect(motionFromKeys(keys(DRIVE, [0, 14, 30, 48], 40), 'RHB')).toBeNull();                 // released after the impact
    expect(motionFromKeys(keys(DRIVE, [0, 14, 30, 9000]), 'RHB')).toBeNull();                   // far too long
  });
});

describe('Two balls from one session', () => {
  const wrist = (m: NonNullable<ReturnType<typeof motionFromKeys>>, frame: number) => sw(m, frame, 18, new THREE.Vector3(1, 0, 0));
  it('give visibly different batter motion, each from its own keypoints', () => {
    const drive = motionFromKeys(keys(DRIVE), 'RHB')!, leave = motionFromKeys(keys(LEAVE), 'RHB')!;
    // the forearm at the impact: through the line low and forward, against up and still
    const a = wrist(drive, 30), b = wrist(leave, 30);
    expect(a.angleTo(b)).toBeGreaterThan(0.9);                                                   // more than 50 degrees apart
    // and the whole body path differs: the drive strides, the leave does not
    const stride = (m: typeof drive) => Math.abs(m.transl[30][2] - m.transl[0][2]);
    expect(stride(drive)).toBeGreaterThan(stride(leave) + 0.05);
    // at the impact time on the replay, the poses the rig is given differ in many joints
    const ra = bodyAt(drive, clipTime(drive, 2.15, 2.15)).rot, rb = bodyAt(leave, clipTime(leave, 2.15, 2.15)).rot;
    expect(ra.filter((q, j) => q.angleTo(rb[j]) > 0.3).length).toBeGreaterThanOrEqual(4);
  });
  it('never share a motion: each ball reads only its own story', () => {
    const story = (k: KeyPose) => ({ delivery: null, keys: k });
    const one = parseBallStory(story(keys(DRIVE)))!, two = parseBallStory(story(keys(LEAVE)))!;
    expect(one.motion.keys?.stages[2].pts.leftWrist.x).toBeCloseTo(0.3); expect(two.motion.keys?.stages[2].pts.leftWrist.x).toBeCloseTo(0.5);
    expect(parseBallStory({ delivery: null })!.motion).toEqual({ body: null, keys: null });  // a ball with no motion carries none: it does not borrow the last one
  });
  it('plays the lead-in on the first frame whatever the ball', () => {
    for (const k of [keys(DRIVE), keys(LEAVE)]) { const m = motionFromKeys(k, 'RHB')!; expect(clipTime(m, 0.05 - LEAD_IN, 2.15)).toBeCloseTo(0); }
  });
});
