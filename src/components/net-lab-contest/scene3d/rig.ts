// A rigged human for the scene. THIS FILE IS THE ONE PLACE THE FIGURE IS DEFINED: to swap the model, change `RIG` below (file, bone names, scale,
// where the head sits) and nothing else. The current model is "Man Base Character" by Grab3D (CC0 1.0, AI-assisted base mesh, see THIRD_PARTY_NOTICES.md).
// It is dressed in whites (vertex colours by the bone that moves each vertex; the face and hair keep the model's own texture), boots and gloves, with
// pads, helmet with grille, caps and a bat built in code. It is posed, not played: `pose()` takes where the pelvis, feet, hands and head should be and
// solves the legs and arms (two-bone IK) and the spine, so one rig can stand, stride, play a shot or crouch behind the stumps. All positions are
// three.js world coordinates in metres (use `G` to go from the engine's ground frame).
import * as THREE from 'three';
import { SMPL_PARENT } from '@/lib/net-lab/contest/body';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { woodMap } from './textures';

/** Everything that is specific to the model file. */
export const RIG = {
  url: '/net-lab/models/batter_grab3d_man_base_web.glb',
  /** the model is 1.80 m as supplied (its Armature node carries the cm-to-m scale); this multiplies it */
  baseScale: 1,
  /** the head bone is scaled by this (1 for a natural head); the helmet and caps are built for a head this much bigger */
  headScale: 1,
  /** where the middle of the skull is, from the head bone, in metres up the head */
  headUp: 0.135,
  /** helmet and cap size relative to the geometry below, which is built for a large head */
  headgearScale: 0.84,
  bones: {
    pelvis: 'Hips', spine: 'Spine01', chest: 'Spine', neck: 'neck', head: 'Head',
    shL: 'LeftArm', elL: 'LeftForeArm', wrL: 'LeftHand', shR: 'RightArm', elR: 'RightForeArm', wrR: 'RightHand',
    hipL: 'LeftUpLeg', knL: 'LeftLeg', anL: 'LeftFoot', toL: 'LeftToeBase', hipR: 'RightUpLeg', knR: 'RightLeg', anR: 'RightFoot', toR: 'RightToeBase',
  },
  /** GVHMR's 24 SMPL joints to this model's bones (22 and 23, the hands, are skipped: this model has no fingers and GVHMR gives no rotation for them) */
  smpl: ['Hips', 'LeftUpLeg', 'RightUpLeg', 'Spine02', 'LeftLeg', 'RightLeg', 'Spine01', 'LeftFoot', 'RightFoot', 'Spine', 'LeftToeBase', 'RightToeBase', 'neck', 'LeftShoulder', 'RightShoulder', 'Head', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand'],
} as const;
export const MODEL_URL = RIG.url;
export const BASE_SCALE = RIG.baseScale;
export const HEAD_SCALE = RIG.headScale;
export const G = (x: number, y: number, z = 0) => new THREE.Vector3(-x, z, y);
const UP = new THREE.Vector3(0, 1, 0);

export type Look = { skin: string; cap: number; kind: 'batter' | 'fielder' | 'keeper' | 'bowler'; scale?: number; /** boot colour (default white boots) */ boot?: number };
export type Foot = { p: THREE.Vector3; dir: THREE.Vector3 };
export type Spec = {
  pelvis: THREE.Vector3; pelvisFwd: THREE.Vector3; chestFwd: THREE.Vector3; lean: number; headDir: THREE.Vector3;
  footL: Foot; footR: Foot; handL: THREE.Vector3; handR: THREE.Vector3;
  /** a fall of the elbows (default 1), for a wide-elbowed grip */
  elbow?: number;
  /** optional: where the supported knee and elbow landmarks are. When given, the solve bends each limb towards them instead of the default direction. */
  kneeL?: THREE.Vector3; kneeR?: THREE.Vector3; elbowL?: THREE.Vector3; elbowR?: THREE.Vector3;
};
export type Figure = {
  root: THREE.Group; look: Look; scale: number; height: number;
  /** The body's own measurements in the world, after scaling: where a joint sits when the pelvis is at a point */
  hipOffset: { l: THREE.Vector3; r: THREE.Vector3 }; legLen: { thigh: number; shin: number }; ankleH: number; armLen: { up: number; fore: number };
  pose: (s: Spec) => void;
  /** Pose from GVHMR: world rotations of SMPL joints 0..21 (as `place` returns them) and where the pelvis is. The feet are put on the ground. */
  poseBody: (rot: THREE.Quaternion[], pelvis: THREE.Vector3) => void;
  /** after poseBody: put the top and bottom hand at these points (both on the bat's handle), elbows folding down and out */
  reachHands: (top: THREE.Vector3, bottom: THREE.Vector3) => void;
  /** Where the joints are now */
  joint: (name: 'shoulderL' | 'shoulderR' | 'head' | 'wristL' | 'wristR' | 'pelvis' | 'ankleL' | 'ankleR') => THREE.Vector3;
  /** A bat held by the figure: place it from the grip and the toe */
  bat: THREE.Group | null; setBat: (grip: THREE.Vector3, toe: THREE.Vector3, face: THREE.Vector3) => void;
  dispose: () => void;
};
export type Template = { scene: THREE.Group };

let loading: Promise<Template> | null = null;
export function loadRig(url = MODEL_URL): Promise<Template> {
  if (!loading) loading = fetch(url).then((r) => { if (!r.ok) throw new Error(`rig ${r.status}`); return r.arrayBuffer(); }).then((buf) => new Promise<Template>((res, rej) => new GLTFLoader().parse(buf, '', (g) => res({ scene: g.scene }), rej))).catch((e) => { loading = null; throw e; });
  return loading;
}

const NAMES = RIG.bones;
type Key = keyof typeof NAMES;

const col = (hex: string | number) => new THREE.Color(hex);
const std = (c: number | string, rough = 0.8, metal = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });
const tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpM = new THREE.Matrix4();

/** A rotation that takes the model's own axes (left, up, forward) to these directions */
function basis(fwd: THREE.Vector3, up: THREE.Vector3): THREE.Quaternion {
  const f = fwd.clone().normalize(), l = new THREE.Vector3().crossVectors(up, f).normalize(), u = new THREE.Vector3().crossVectors(f, l).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(tmpM.makeBasis(l, u, f));
}
const level = (v: THREE.Vector3) => { const h = v.clone().setY(0); return h.lengthSq() < 1e-8 ? new THREE.Vector3(0, 0, 1) : h.normalize(); };
/** forward pitched down by `a` (a lean of the body forward) */
const pitched = (fwd: THREE.Vector3, a: number) => { const f = level(fwd); return { fwd: f.clone().multiplyScalar(Math.cos(a)).addScaledVector(UP, -Math.sin(a)), up: UP.clone().multiplyScalar(Math.cos(a)).addScaledVector(f, Math.sin(a)) }; };

export function createFigure(tpl: Template, look: Look): Figure {
  const root = new THREE.Group(), model = cloneSkinned(tpl.scene) as THREE.Group, scale = (look.scale ?? 1) * BASE_SCALE;
  root.add(model); model.scale.setScalar(scale); root.updateMatrixWorld(true);
  const bones = {} as Record<Key, THREE.Object3D>;
  for (const k of Object.keys(NAMES) as Key[]) { const b = model.getObjectByName(NAMES[k]); if (!b) throw new Error(`rig: no bone ${NAMES[k]}`); bones[k] = b; }
  const home = new Map<THREE.Object3D, { p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3 }>();
  model.traverse((o) => { if ((o as THREE.Bone).isBone) home.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }); });
  const p0 = {} as Record<Key, THREE.Vector3>, q0 = {} as Record<Key, THREE.Quaternion>;
  for (const k of Object.keys(bones) as Key[]) { p0[k] = bones[k].getWorldPosition(new THREE.Vector3()); q0[k] = bones[k].getWorldQuaternion(new THREE.Quaternion()); }
  // the model's own axes at bind: forward is where the toes point, left where the left hip is, up from the pelvis to the head
  const mUp = p0.head.clone().sub(p0.pelvis).normalize(), mFwd = p0.toL.clone().sub(p0.anL).setY(0).normalize(), mLeft = p0.hipL.clone().sub(p0.hipR).setY(0).normalize();
  void mLeft; const bindInv = basis(mFwd, mUp).invert();

  // colours: whites for the kit, gloves on the hands, boots on the feet. The head and neck keep the model's own texture (face and hair), tinted a little
  // by the look's skin tone, so every other vertex gets a plain colour from the bone that moves it.
  const white = col(look.kind === 'keeper' ? 0xf0eadb : 0xfbf9f2).convertSRGBToLinear(), glove = col(look.kind === 'keeper' ? 0xcdbb83 : 0xe7e3d4).convertSRGBToLinear(), boot = col(look.boot ?? 0xeeebe0).convertSRGBToLinear();
  model.traverse((o) => {
    const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return;
    const src = m.material as THREE.MeshStandardMaterial;
    const geo = m.geometry.clone(), j = geo.getAttribute('skinIndex'), w = geo.getAttribute('skinWeight'), n = geo.getAttribute('position').count, colors = new Float32Array(n * 3);
    const names = m.skeleton.bones.map((b) => b.name), skinBone = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const wk = w.getComponent(i, k); if (wk > bw) { bw = wk; best = j.getComponent(i, k); } }
      const nm = names[best]; let c = white;
      if (nm === NAMES.head || nm === NAMES.neck || nm === 'head_end' || nm === 'headfront') skinBone[i] = 1; else if (nm === NAMES.wrL || nm === NAMES.wrR) c = glove; else if (nm === NAMES.toL || nm === NAMES.toR || nm === NAMES.anL || nm === NAMES.anR) c = boot;
      colors.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    // two draw groups: the kit (vertex colours) and the head (the model's texture)
    const idx = geo.getIndex();
    if (idx) {
      const kit: number[] = [], head: number[] = [];
      for (let t = 0; t < idx.count; t += 3) { const a = idx.getX(t), b2 = idx.getX(t + 1), c2 = idx.getX(t + 2); (skinBone[a] + skinBone[b2] + skinBone[c2] >= 2 ? head : kit).push(a, b2, c2); }
      geo.setIndex([...kit, ...head]); geo.clearGroups(); geo.addGroup(0, kit.length, 0); geo.addGroup(kit.length, head.length, 1);
    }
    const kitMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
    const headMat = new THREE.MeshStandardMaterial({ map: src.map, color: new THREE.Color(0xffffff).lerp(col(look.skin), 0.3), roughness: 0.75, metalness: 0 });
    m.geometry = geo; m.material = idx ? [kitMat, headMat] : kitMat; m.frustumCulled = false; m.castShadow = true;
  });

  // ── dressing: parts built at bind pose in world metres, then attached to their bone ──────────────────────────────
  const owned: Array<THREE.BufferGeometry | THREE.Material> = [];
  const keep = <T extends THREE.BufferGeometry | THREE.Material>(x: T) => { owned.push(x); return x; };
  const fit = (bone: THREE.Object3D, o: THREE.Object3D, at: THREE.Vector3, q: THREE.Quaternion) => { o.position.copy(at); o.quaternion.copy(q); o.updateMatrix(); o.updateMatrixWorld(true); o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { c.castShadow = true; } }); bone.updateWorldMatrix(true, false); bone.attach(o); };
  const bindQ = basis(mFwd, mUp);                          // the model's frame in the world at bind
  const at = (b: THREE.Vector3, l: number, u: number, f: number) => b.clone().addScaledVector(mLeft, l * scale).addScaledVector(mUp, u * scale).addScaledVector(mFwd, f * scale);
  const m = {
    pad: keep(std(0xf2efe5, 0.62)), rib: keep(std(0xdcd8c8, 0.7)), strap: keep(std(0x2b2d33, 0.8)), helm: keep(std(look.kind === 'bowler' ? 0x1f3a82 : 0x1b2a5c, 0.38, 0.1)), bar: keep(std(0x9aa0aa, 0.35, 0.8)),
    cap: keep(std(look.cap, 0.82)), glove: keep(std(look.kind === 'keeper' ? 0xcdbb83 : 0xe9e5d6, 0.7)), blade: keep(new THREE.MeshStandardMaterial({ map: woodMap(), color: 0xf3dfae, roughness: 0.55 })), grip: keep(std(0x1f2230, 0.85)),
  };
  const heavy = look.kind === 'batter' || look.kind === 'keeper';
  if (heavy) {
    for (const [side, kn, an] of [['L', 'knL', 'anL'], ['R', 'knR', 'anR']] as const) {
      const top = p0[kn], bot = p0[an], mid = top.clone().add(bot).multiplyScalar(0.5), len = top.distanceTo(bot) * 1.4;
      const kQ = bindQ.clone(), g = new THREE.Group();
      const pad = new THREE.Mesh(keep(new THREE.BoxGeometry(0.135, len, 0.07)), m.pad); g.add(pad);
      for (const k of [-1, 0, 1]) { const r = new THREE.Mesh(keep(new THREE.BoxGeometry(0.024, len * 0.84, 0.014)), m.rib); r.position.set(k * 0.045, 0, 0.048); g.add(r); }
      const knee = new THREE.Mesh(keep(new THREE.BoxGeometry(0.13, 0.1, 0.11)), m.pad); knee.position.set(0, len / 2 - 0.05, 0.012); g.add(knee);
      void side; fit(bones[kn], g, mid.clone().addScaledVector(mFwd, 0.05).addScaledVector(mUp, 0.06), kQ);
      // the pad's long axis is up in the model frame; the bone's shin leans a little, but the pad is tied on and follows the bone
    }
  }
  // the head: a helmet with a grille for a batter, a cap for the others
  const headC = at(p0.head, 0, RIG.headUp / scale, 0.0);
  if (look.kind === 'batter') {
    const g = new THREE.Group(), r = 0.158; g.scale.setScalar(RIG.headgearScale / HEAD_SCALE);
    const dome = new THREE.Mesh(keep(new THREE.SphereGeometry(r, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.56)), m.helm); dome.scale.set(1, 1.02, 1.12); g.add(dome);
    const peak = new THREE.Mesh(keep(new THREE.BoxGeometry(0.2, 0.012, 0.1)), m.helm); peak.position.set(0, r * 0.28, 0.16); peak.rotation.x = 0.12; g.add(peak);
    for (const s of [-1, 1]) { const ear = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.075, 0.075, 0.014, 18)), m.helm); ear.rotation.z = Math.PI / 2; ear.position.set(s * (r * 0.97), -0.02, 0.0); g.add(ear); }
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.0042, 0.0042, 0.27, 6)), m.bar); b.rotation.z = Math.PI / 2; b.position.set(0, 0.075 - i * 0.045, 0.162 - Math.abs(i - 1.2) * 0.01); g.add(b); }
    for (const x of [-0.07, 0, 0.07]) { const b = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.0042, 0.0042, 0.17, 6)), m.bar); b.position.set(x, -0.0, 0.168); g.add(b); }
    fit(bones.head, g, headC, bindQ);
  } else {
    const g = new THREE.Group(), r = 0.152; g.scale.setScalar(RIG.headgearScale / HEAD_SCALE);
    const dome = new THREE.Mesh(keep(new THREE.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)), m.cap); dome.scale.set(1, 0.9, 1.1); g.add(dome);
    const peak = new THREE.Mesh(keep(new THREE.BoxGeometry(0.2, 0.01, 0.1)), m.cap); peak.position.set(0, 0.02, 0.17); peak.rotation.x = 0.14; g.add(peak);
    fit(bones.head, g, headC.clone().addScaledVector(mUp, 0.02), bindQ);
  }
  if (look.kind === 'keeper') {
    for (const k of ['wrL', 'wrR'] as const) { const gl = new THREE.Mesh(keep(new THREE.SphereGeometry(0.1, 14, 10)), m.glove); gl.scale.set(0.9, 0.75, 1.05); fit(bones[k], gl, at(p0[k], 0, 0, 0.05), bindQ); }
  }

  // ── posing ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  const setQ = (b: THREE.Object3D, Q: THREE.Quaternion) => { b.parent!.updateWorldMatrix(true, false); b.parent!.getWorldQuaternion(tmpQ); b.quaternion.copy(tmpQ.invert().multiply(Q)); b.updateMatrixWorld(true); };
  const setP = (b: THREE.Object3D, P: THREE.Vector3) => { b.parent!.updateWorldMatrix(true, false); b.position.copy(b.parent!.worldToLocal(tmpV.copy(P))); b.updateMatrixWorld(true); };
  const frame = (fwd: THREE.Vector3, up: THREE.Vector3, key: Key) => setQ(bones[key], basis(fwd, up).multiply(bindInv).multiply(q0[key]));
  const aim = (key: Key, child: Key, dir: THREE.Vector3) => setQ(bones[key], new THREE.Quaternion().setFromUnitVectors(p0[child].clone().sub(p0[key]).normalize(), dir.clone().normalize()).multiply(q0[key]));
  const len = (a: Key, b: Key) => p0[a].distanceTo(p0[b]);
  const L = { thigh: len('hipL', 'knL'), shin: len('knL', 'anL'), up: len('shL', 'elL'), fore: len('elL', 'wrL') };
  const hipOffset = { l: p0.hipL.clone().sub(p0.pelvis), r: p0.hipR.clone().sub(p0.pelvis) };
  const ankleH = p0.anL.y;
  const world = (k: Key) => bones[k].getWorldPosition(new THREE.Vector3());
  /** two-bone IK: where the middle joint goes, given the ends, the bone lengths and a direction the middle bulges to */
  const mid = (a: THREE.Vector3, b: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3) => {
    const d = b.clone().sub(a), dist = Math.min(d.length(), (l1 + l2) * 0.999), dir = d.normalize(); const x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const perp = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (perp.lengthSq() < 1e-6) perp.set(0, 0, 1).addScaledVector(dir, -dir.z);
    return { m: a.clone().addScaledVector(dir, x).addScaledVector(perp.normalize(), h), end: a.clone().addScaledVector(dir, dist) };
  };
  const pose = (s: Spec) => {
    for (const [o, h] of home) { o.position.copy(h.p); o.quaternion.copy(h.q); o.scale.copy(h.s); }
    root.updateMatrixWorld(true);
    const lean = s.lean, pf = level(s.pelvisFwd), cf = level(s.chestFwd), mf = level(pf.clone().add(cf));
    const a = pitched(pf, lean * 0.35), b = pitched(mf, lean * 0.7), c = pitched(cf, lean);
    frame(a.fwd, a.up, 'pelvis'); setP(bones.pelvis, s.pelvis); frame(b.fwd, b.up, 'spine'); frame(c.fwd, c.up, 'chest');
    const hd = s.headDir.clone().normalize(), hl = level(hd);
    frame(hl.clone().multiplyScalar(0.6).add(cf.clone().multiplyScalar(0.4)), UP, 'neck'); frame(hd, UP, 'head'); bones.head.scale.multiplyScalar(HEAD_SCALE); bones.head.updateMatrixWorld(true);
    // legs
    for (const [hip, kn, an, to, f, off] of [['hipL', 'knL', 'anL', 'toL', s.footL, 1], ['hipR', 'knR', 'anR', 'toR', s.footR, 0]] as const) {
      void off; const H = world(hip), hint = hip === 'hipL' ? s.kneeL : s.kneeR, j = mid(H, f.p, L.thigh, L.shin, hint ? hint.clone().sub(H.clone().add(f.p).multiplyScalar(0.5)) : level(f.dir).addScaledVector(UP, 0.15));
      aim(hip, kn, j.m.clone().sub(H)); aim(kn, an, j.end.clone().sub(j.m));
      const fl = level(f.dir); frame(fl, UP, an); frame(fl, UP, to);
    }
    // arms
    for (const [sh, el, wr, hand, side] of [['shL', 'elL', 'wrL', s.handL, 1], ['shR', 'elR', 'wrR', s.handR, -1]] as const) {
      const S = world(sh), lat = new THREE.Vector3().crossVectors(UP, cf).multiplyScalar(side), eh = sh === 'shL' ? s.elbowL : s.elbowR, j = mid(S, hand, L.up, L.fore, eh ? eh.clone().sub(S.clone().add(hand).multiplyScalar(0.5)) : UP.clone().multiplyScalar(-(s.elbow ?? 1)).addScaledVector(lat, 0.55).addScaledVector(cf, -0.3));
      aim(sh, el, j.m.clone().sub(S)); aim(el, wr, j.end.clone().sub(j.m));
      const dir = j.end.clone().sub(j.m).normalize(); setQ(bones[wr], new THREE.Quaternion().setFromUnitVectors(p0[wr].clone().sub(p0[el]).normalize(), dir).multiply(q0[wr]));
    }
    root.updateMatrixWorld(true);
  };

  // ── GVHMR playback: SMPL's T-pose rest against this model's A-pose ────────────────────────────────────────────────────
  // A SMPL joint's rotation is about world axes with the body in a T-pose facing +z. This model rests in an A-pose facing mFwd. For every joint
  // `rest` is the model's bind orientation turned so its bone lies along the SMPL rest direction (the arms out level) and its front faces +z; the
  // joint's world orientation is then simply SMPL's rotation times that. Leaf joints (toes, wrists) take their parent's correction.
  const sb = RIG.smpl.map((n) => { const b = model.getObjectByName(n); if (!b) throw new Error(`rig: no bone ${n}`); return b; });
  const sw = sb.map((b) => b.getWorldPosition(new THREE.Vector3())), sq = sb.map((b) => b.getWorldQuaternion(new THREE.Quaternion()));
  const smplDir = (l: number, u: number, f: number) => mLeft.clone().multiplyScalar(l).addScaledVector(mUp, u).addScaledVector(mFwd, f).normalize();
  const REST: Array<[number, number, number] | null> = [[0, 1, 0], [0, -1, 0], [0, -1, 0], [0, 1, 0], [0, -1, 0], [0, -1, 0], [0, 1, 0], [0, -0.35, 0.94], [0, -0.35, 0.94], [0, 1, 0], null, null, [0, 1, 0], [1, 0.2, 0], [-1, 0.2, 0], [0, 1, 0], [1, 0, 0], [-1, 0, 0], [1, 0, 0], [-1, 0, 0], null, null];
  const KID: Array<number | string | null> = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, null, null, 15, 16, 17, 'head_end', 18, 19, 20, 21, null, null];
  const corr: THREE.Quaternion[] = [], rest: THREE.Quaternion[] = [], bindQInv = bindQ.clone().invert();
  for (let j = 0; j < sb.length; j++) {
    const dir = REST[j], kid = KID[j], kidPos = typeof kid === 'number' ? sw[kid] : typeof kid === 'string' ? model.getObjectByName(kid)?.getWorldPosition(new THREE.Vector3()) : null;
    corr[j] = dir && kidPos ? new THREE.Quaternion().setFromUnitVectors(smplDir(...dir), kidPos.clone().sub(sw[j]).normalize()) : (corr[SMPL_PARENT[j]] ?? new THREE.Quaternion()).clone();
    rest[j] = bindQInv.clone().multiply(corr[j].clone().invert()).multiply(sq[j]);
  }
  const poseBody = (rot: THREE.Quaternion[], pelvisP: THREE.Vector3) => {
    for (const [o, h] of home) { o.position.copy(h.p); o.quaternion.copy(h.q); o.scale.copy(h.s); }
    root.updateMatrixWorld(true);
    setP(sb[0], pelvisP);
    for (let j = 0; j < sb.length; j++) setQ(sb[j], rot[j].clone().multiply(rest[j]));
    // feet on the ground: the lower ankle sits at ankle height (the model is a little taller or shorter than SMPL's body, so this keeps it planted)
    const low = Math.min(world('anL').y, world('anR').y);
    setP(sb[0], pelvisP.clone().add(new THREE.Vector3(0, ankleH - low, 0)));
    bones.head.scale.multiplyScalar(HEAD_SCALE); bones.head.updateMatrixWorld(true);
    root.updateMatrixWorld(true);
  };

  const reachHands = (top: THREE.Vector3, bottom: THREE.Vector3) => {
    const cf = level(new THREE.Vector3().crossVectors(UP, world('shR').sub(world('shL'))).normalize());
    for (const [sh, el, wr, hand, side] of [['shL', 'elL', 'wrL', top, 1], ['shR', 'elR', 'wrR', bottom, -1]] as const) {
      const S = world(sh), lat = new THREE.Vector3().crossVectors(UP, cf).multiplyScalar(side), j = mid(S, hand, L.up, L.fore, UP.clone().multiplyScalar(-1).addScaledVector(lat, 0.55).addScaledVector(cf, -0.3));
      aim(sh, el, j.m.clone().sub(S)); aim(el, wr, j.end.clone().sub(j.m));
      const dir = j.end.clone().sub(j.m).normalize(); setQ(bones[wr], new THREE.Quaternion().setFromUnitVectors(p0[wr].clone().sub(p0[el]).normalize(), dir).multiply(q0[wr]));
    }
    root.updateMatrixWorld(true);
  };

  // the bat: blade, shoulders, handle and grip in one group; set from the top hand's grip and where the toe is
  let bat: THREE.Group | null = null;
  if (look.kind === 'batter') {
    bat = new THREE.Group();
    const blade = new THREE.Mesh(keep(new THREE.BoxGeometry(0.108, 0.56, 0.04)), m.blade); blade.position.set(0, -0.5, 0); bat.add(blade);       // y runs from the top of the handle (0) to the toe (-0.86)
    const shoulder = new THREE.Mesh(keep(new THREE.BoxGeometry(0.098, 0.1, 0.034)), m.blade); shoulder.position.set(0, -0.19, 0); bat.add(shoulder);
    const spine = new THREE.Mesh(keep(new THREE.BoxGeometry(0.03, 0.5, 0.034)), m.blade); spine.position.set(0, -0.5, -0.03); bat.add(spine);
    const handle = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.0145, 0.0145, 0.3, 10)), m.grip); handle.position.set(0, -0.09, 0); bat.add(handle);
    bat.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
    bat.matrixAutoUpdate = true; root.add(bat);
  }
  const setBat = (grip: THREE.Vector3, toe: THREE.Vector3, face: THREE.Vector3) => {
    if (!bat) return; const d = toe.clone().sub(grip).normalize(), y = d.clone().negate(), z = face.clone().addScaledVector(y, -face.dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z).normalize();
    bat.quaternion.setFromRotationMatrix(tmpM.makeBasis(x, y, z)); bat.position.copy(grip).addScaledVector(d, -0.05);
  };

  const height = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()).y;
  return {
    root, look, scale, height, hipOffset, legLen: { thigh: L.thigh, shin: L.shin }, ankleH, armLen: { up: L.up, fore: L.fore }, pose, poseBody, reachHands, bat, setBat,
    joint: (n) => world(({ shoulderL: 'shL', shoulderR: 'shR', head: 'head', wristL: 'wrL', wristR: 'wrR', pelvis: 'pelvis', ankleL: 'anL', ankleR: 'anR' } as const)[n]),
    dispose: () => { owned.forEach((o) => o.dispose()); model.traverse((o) => { const mm = o as THREE.SkinnedMesh; if (mm.isSkinnedMesh) { mm.geometry.dispose(); for (const mat of ([] as THREE.Material[]).concat(mm.material)) mat.dispose(); } }); },
  };
}
