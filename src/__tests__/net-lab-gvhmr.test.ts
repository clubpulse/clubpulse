/** @jest-environment node */
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { alignTo, bodyAt, clipTime, globalRotations, LEAD_IN, mirrorFrame, pelvisWorld, place, SMPL_HEIGHT_M } from '@/lib/net-lab/contest/body';
import { gvhmrAllowed, parseBodyMotion, SMPL_PARENT, type BodyMotion } from '@/lib/net-lab/contest/bodyspec';
import { RIG } from '@/components/net-lab-contest/scene3d/rig';
import { parseTrackerBody, trackerFromEnv } from '@/lib/net-lab/tracker';

const T = 12;
const motion = (over: Partial<BodyMotion> = {}): BodyMotion => ({
  fps: 30, globalOrient: Array.from({ length: T }, () => [0, 0, 0]), bodyPose: Array.from({ length: T }, () => new Array(63).fill(0)),
  transl: Array.from({ length: T }, (_, i) => [0, 0.9, i * 0.01]), impactFrame: 6, releaseFrame: null, source: 'gvhmr', bat: null, grip: null, ...over,
});
const close = (a: THREE.Vector3, b: THREE.Vector3, d = 1e-6) => expect(a.distanceTo(b)).toBeLessThan(d);

describe('GVHMR body motion: the payload', () => {
  it('accepts the SMPL shape and bounds everything', () => {
    expect(parseBodyMotion(motion())).toMatchObject({ fps: 30, impactFrame: 6 });
    expect(parseBodyMotion(null)).toBeNull();
    expect(parseBodyMotion({ ...motion(), fps: 2 })).toBeNull();
    expect(parseBodyMotion({ ...motion(), bodyPose: motion().bodyPose.map((r) => r.slice(0, 60)) })).toBeNull();
    expect(parseBodyMotion({ ...motion(), globalOrient: motion().globalOrient.slice(1) })).toBeNull();
    expect(parseBodyMotion({ ...motion(), transl: motion().transl.map(() => [0, 500, 0]) })).toBeNull();
    expect(parseBodyMotion({ ...motion(), globalOrient: motion().globalOrient.map(() => [0, Number.NaN, 0]) })).toBeNull();
    const long = Array.from({ length: 700 }, () => [0, 0, 0]);
    expect(parseBodyMotion({ fps: 240, globalOrient: long, bodyPose: long.map(() => new Array(63).fill(0)), transl: long })).toBeNull();
    expect(parseBodyMotion({ ...motion(), impactFrame: 99 })?.impactFrame).toBeNull();
  });
  it('rides on a tracker reply and is dropped when it is not valid', () => {
    const base = { state: 'ready' };
    expect(parseTrackerBody({ ...base, body: motion() })?.body?.fps).toBe(30);
    expect(parseTrackerBody({ ...base, body: { fps: 30 } })?.body).toBeNull();
    expect(parseTrackerBody(base)?.body).toBeNull();
  });
});

describe('GVHMR output is locked to the Net Lab switch and the allow-list', () => {
  const on = { NEXT_PUBLIC_NETLAB_CONTEST_ENABLED: 'true', NETLAB_GVHMR_ENABLED: 'true', NETLAB_GVHMR_USER_IDS: 'u-ishwar, U-HARI' };
  it('lets only listed people in, and only with both switches on', () => {
    expect(gvhmrAllowed('u-ishwar', on)).toBe(true);
    expect(gvhmrAllowed('u-hari', on)).toBe(true);                       // case does not matter
    expect(gvhmrAllowed('someone-else', on)).toBe(false);
    expect(gvhmrAllowed(null, on)).toBe(false);
    expect(gvhmrAllowed('u-ishwar', { ...on, NETLAB_GVHMR_ENABLED: undefined })).toBe(false);
    expect(gvhmrAllowed('u-ishwar', { ...on, NEXT_PUBLIC_NETLAB_CONTEST_ENABLED: 'false' })).toBe(false);
    expect(gvhmrAllowed('u-ishwar', { ...on, NETLAB_GVHMR_USER_IDS: '' })).toBe(false);
    expect(gvhmrAllowed('', { ...on, NETLAB_GVHMR_USER_IDS: ',' })).toBe(false);
  });
});

describe('GVHMR body motion: kinematics and placement', () => {
  it('walks the tree: a rotated parent carries its children, relative rotations compose', () => {
    const m = motion();
    m.globalOrient[0] = [0, Math.PI / 2, 0];
    m.bodyPose[0][3 * (4 - 1) + 1] = Math.PI / 2;                          // joint 4 (left knee) turned a further quarter about y
    const r = globalRotations(m, 0);
    expect(r).toHaveLength(22);
    const q = (a: number) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a);
    expect(r[1].angleTo(q(Math.PI / 2))).toBeLessThan(1e-6);               // a hip inherits the pelvis
    expect(r[7].angleTo(q(Math.PI))).toBeLessThan(1e-6);                   // the left ankle: pelvis + hip(0) + knee(90) = 180
    expect(SMPL_PARENT.length).toBe(24);
  });
  it('holds the first and last frames outside the clip and blends between frames', () => {
    const m = motion();
    close(bodyAt(m, -1).transl, new THREE.Vector3(0, 0.9, 0));
    close(bodyAt(m, 99).transl, new THREE.Vector3(0, 0.9, 0.11));
    close(bodyAt(m, 0.5 / 30).transl, new THREE.Vector3(0, 0.9, 0.005));
  });
  it('mirrors left to right: a reflection, with the two sides swapped', () => {
    const m = motion();
    m.bodyPose[0][3 * (16 - 1) + 2] = 0.8;                                 // the left shoulder rotated about z
    const f = bodyAt(m, 0), mir = mirrorFrame(f);
    const lShoulder = f.rot[16], rMirror = mir.rot[17];
    expect(rMirror.x).toBeCloseTo(lShoulder.x); expect(rMirror.y).toBeCloseTo(-lShoulder.y); expect(rMirror.z).toBeCloseTo(-lShoulder.z); expect(rMirror.w).toBeCloseTo(lShoulder.w);
    expect(mir.transl.x).toBeCloseTo(-f.transl.x);
    // mirroring twice is the identity
    const back = mirrorFrame(mir);
    f.rot.forEach((q, i) => expect(q.angleTo(back.rot[i])).toBeLessThan(1e-6));
  });
  it('turns any facing so the hips line runs away from the bowler, and puts the pelvis over the stance', () => {
    for (const yaw of [0, 1, 2.5, -2, Math.PI]) {
      const m = motion(); m.globalOrient[0] = [0, yaw, 0];
      const a = alignTo(bodyAt(m, 0), { pelvis: { x: 0.3, z: 1.1 }, hips: { x: 0, z: -1 } });
      const p = place(bodyAt(m, 0), a);
      // right hip minus left hip, in the scene, is -z (the right hip is away from the bowler at +z)
      const h = new THREE.Vector3(-1, 0, 0).applyQuaternion(p.rot[0]); h.y = 0;
      close(h.normalize(), new THREE.Vector3(0, 0, -1), 1e-5);
      expect(p.pelvis.x).toBeCloseTo(0.3, 5); expect(p.pelvis.z).toBeCloseTo(1.1, 5);
    }
  });
  it('can anchor the pelvis at another frame, such as the impact: it is there, and the stride before it is GVHMR\'s', () => {
    const m = motion({ globalOrient: Array.from({ length: T }, () => [0, 1.3, 0]) });
    const f0 = bodyAt(m, 0), fi = bodyAt(m, 6 / 30), a = alignTo(f0, { pelvis: { x: 0.2, z: -8 }, hips: { x: 0, z: -1 } }, 1, fi);
    const pi = place(fi, a).pelvis, p0 = place(f0, a).pelvis;
    expect(pi.x).toBeCloseTo(0.2, 5); expect(pi.z).toBeCloseTo(-8, 5);
    expect(p0.distanceTo(pi)).toBeCloseTo(0.06, 5);                        // six frames of 1 cm earlier
  });
  it('keeps the root motion, scaled to the rig, after the first frame', () => {
    const m = motion({ globalOrient: Array.from({ length: T }, () => [0, Math.PI / 2, 0]) });
    const f0 = bodyAt(m, 0), s = 1.8 / SMPL_HEIGHT_M, a = alignTo(f0, { pelvis: { x: 0, z: 0 }, hips: { x: 0, z: -1 } }, s);
    const p0 = place(f0, a).pelvis, p1 = place(bodyAt(m, 10 / 30), a).pelvis;
    expect(p1.distanceTo(p0)).toBeCloseTo(0.1 * s, 5);                     // ten frames of 1 cm, scaled
    expect(p0.y).toBeCloseTo((pelvisWorld(f0).y) * s, 5);                  // height is the rig's, not slid
  });
  it('lines the impact frame up with the replay impact, in real time', () => {
    const m = motion({ impactFrame: 6 });
    expect(clipTime(m, 2.15, 2.15)).toBeCloseTo(6 / 30);
    expect(clipTime(m, 2.65, 2.15)).toBeCloseTo(6 / 30 + 0.5);
    expect(clipTime(motion({ impactFrame: null }), 1, 1)).toBeCloseTo(Math.round(T * 0.6) / 30);
  });
  it('lines BOTH release and impact up, at one slow-motion rate, with the lead-in playing the stance from the first frame', () => {
    const m = motion({ releaseFrame: 2, impactFrame: 8 });                  // 0.2 s of clip between release and impact
    expect(clipTime(m, 0.05, 2.15)).toBeCloseTo(2 / 30);                    // the replay's release is the clip's release
    expect(clipTime(m, 2.15, 2.15)).toBeCloseTo(8 / 30);                    // and its impact the clip's impact
    expect(clipTime(m, 1.1, 2.15)).toBeCloseTo(2 / 30 + (1.05 / 2.1) * (6 / 30));   // halfway between them is halfway between the frames
    expect(clipTime(m, 3.15, 2.15)).toBeGreaterThan(8 / 30);               // the follow-through goes on at the same rate
    expect(clipTime(m, 0.05 - LEAD_IN, 2.15)).toBeCloseTo(0);              // the lead-in opens on the first frame
    expect(clipTime(m, 0.05 - LEAD_IN / 2, 2.15)).toBeCloseTo(1 / 30);     // and reaches the release at the release
  });
  it('drops a payload whose release is not before its impact', () => {
    const m = parseBodyMotion({ ...motion(), releaseFrame: 9, impactFrame: 6 });
    expect(m?.releaseFrame).toBeNull(); expect(m?.impactFrame).toBeNull();
  });
});

describe('The rig map', () => {
  // read the model's own node names from the GLB (its JSON chunk), so the map cannot drift from the file
  const glb = fs.readFileSync(path.join(process.cwd(), 'public', RIG.url.replace(/^\//, '')));
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8')) as { nodes: Array<{ name?: string }> };
  const names = new Set(json.nodes.map((n) => n.name));
  it('maps SMPL joints 0..21 to distinct bones that exist in the model, and skips the hands (22, 23)', () => {
    expect(RIG.smpl).toHaveLength(22);
    expect(new Set(RIG.smpl).size).toBe(22);
    for (const n of RIG.smpl) expect(names.has(n)).toBe(true);
    expect(names.has('head_end')).toBe(true);
  });
  it('is the README map', () => {
    const readme: Record<number, string> = { 0: 'Hips', 1: 'LeftUpLeg', 2: 'RightUpLeg', 3: 'Spine02', 4: 'LeftLeg', 5: 'RightLeg', 6: 'Spine01', 7: 'LeftFoot', 8: 'RightFoot', 9: 'Spine', 10: 'LeftToeBase', 11: 'RightToeBase', 12: 'neck', 13: 'LeftShoulder', 14: 'RightShoulder', 15: 'Head', 16: 'LeftArm', 17: 'RightArm', 18: 'LeftForeArm', 19: 'RightForeArm', 20: 'LeftHand', 21: 'RightHand' };
    RIG.smpl.forEach((n, i) => expect(n).toBe(readme[i]));
  });
});

describe('The tracker is asked for body motion only when told to', () => {
  const job = { storagePath: 'u/s/b.mp4', playbackUrl: null, handedness: 'RHB' as const, cameraEnd: 'bowler' as const };
  const call = async (extra: object) => {
    let sent: Record<string, unknown> = {};
    const f = (async (_u: unknown, init: { body: string }) => { sent = JSON.parse(init.body); return new Response(JSON.stringify({ state: 'ready', body: motion() }), { status: 200 }); }) as unknown as typeof fetch;
    const r = await trackerFromEnv({ NET_LAB_TRACKER_URL: 'http://tracker.test/analyse' }, f).read({ ...job, ...extra });
    return { sent, r };
  };
  it('sends wantBody for an allowed person and nothing otherwise', async () => {
    expect((await call({ wantBody: true })).sent.wantBody).toBe(true);
    expect('wantBody' in (await call({})).sent).toBe(false);
  });
  it('returns the body it parsed', async () => { expect((await call({ wantBody: true })).r.body?.fps).toBe(30); });
});
