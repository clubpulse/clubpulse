// A rigged human for the scene: the "Cesium Man" skeleton and skin (CC BY 4.0, (c) 2017 Cesium, see THIRD_PARTY_NOTICES.md), recoloured with vertex
// colours into whites, boots and gloves, and dressed with pads, helmet with grille, caps and a bat. It is posed, not played: `pose()` takes where the
// pelvis, feet, hands and head should be and solves the legs and arms (two-bone IK) and the spine, so one rig can stand, stride, play a shot or
// crouch behind the stumps. All positions are three.js world coordinates in metres (use `G` to go from the engine's ground frame).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { woodMap } from './textures';

export const MODEL_URL = '/net-lab/models/cesium-man.glb';
/** The skin is 1.51 m tall as modelled; this makes a 1.80 m player */
export const BASE_SCALE = 1.19;
/** The skin's head is big for the body (a box 0.34 wide); the head bone is shrunk to a natural size, and the helmet and caps are built for the full-size head and shrink with it */
export const HEAD_SCALE = 0.66;
export const G = (x: number, y: number, z = 0) => new THREE.Vector3(-x, z, y);
const UP = new THREE.Vector3(0, 1, 0);

export type Look = { skin: string; cap: number; kind: 'batter' | 'fielder' | 'keeper' | 'bowler'; scale?: number };
export type Foot = { p: THREE.Vector3; dir: THREE.Vector3 };
export type Spec = {
  pelvis: THREE.Vector3; pelvisFwd: THREE.Vector3; chestFwd: THREE.Vector3; lean: number; headDir: THREE.Vector3;
  footL: Foot; footR: Foot; handL: THREE.Vector3; handR: THREE.Vector3;
  /** a fall of the elbows (default 1), for a wide-elbowed grip */
  elbow?: number;
};
export type Figure = {
  root: THREE.Group; look: Look; scale: number; height: number;
  /** The body's own measurements in the world, after scaling: where a joint sits when the pelvis is at a point */
  hipOffset: { l: THREE.Vector3; r: THREE.Vector3 }; legLen: { thigh: number; shin: number }; ankleH: number; armLen: { up: number; fore: number };
  pose: (s: Spec) => void;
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

const NAMES = {
  pelvis: 'Skeleton_torso_joint_1', spine: 'Skeleton_torso_joint_2', chest: 'torso_joint_3', neck: 'Skeleton_neck_joint_1', head: 'Skeleton_neck_joint_2',
  shL: 'Skeleton_arm_joint_L__4_', elL: 'Skeleton_arm_joint_L__3_', wrL: 'Skeleton_arm_joint_L__2_',
  shR: 'Skeleton_arm_joint_R', elR: 'Skeleton_arm_joint_R__2_', wrR: 'Skeleton_arm_joint_R__3_',
  hipL: 'leg_joint_L_1', knL: 'leg_joint_L_2', anL: 'leg_joint_L_3', toL: 'leg_joint_L_5',
  hipR: 'leg_joint_R_1', knR: 'leg_joint_R_2', anR: 'leg_joint_R_3', toR: 'leg_joint_R_5',
} as const;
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

  // colours: whites, skin for the head and neck, gloves on the hands, boots on the feet
  const skin = col(look.skin).convertSRGBToLinear(), white = col(look.kind === 'keeper' ? 0xf0eadb : 0xfbf9f2).convertSRGBToLinear(), glove = col(look.kind === 'keeper' ? 0xcdbb83 : 0xe7e3d4).convertSRGBToLinear(), boot = col(0xeeebe0).convertSRGBToLinear();
  model.traverse((o) => {
    const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return;
    const geo = m.geometry.clone(), j = geo.getAttribute('skinIndex'), w = geo.getAttribute('skinWeight'), n = geo.getAttribute('position').count, colors = new Float32Array(n * 3);
    const names = m.skeleton.bones.map((b) => b.name);
    for (let i = 0; i < n; i++) {
      let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const wk = w.getComponent(i, k); if (wk > bw) { bw = wk; best = j.getComponent(i, k); } }
      const nm = names[best]; let c = white;
      if (nm === NAMES.head || nm === NAMES.neck) c = skin; else if (nm === NAMES.wrL || nm === NAMES.wrR) c = glove; else if (nm === NAMES.toL || nm === NAMES.toR || nm === NAMES.anL || nm === NAMES.anR) c = boot;
      colors.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    m.geometry = geo; m.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }); m.frustumCulled = false; m.castShadow = true;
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
      const pad = new THREE.Mesh(keep(new THREE.BoxGeometry(0.15, len, 0.085)), m.pad); g.add(pad);
      for (const k of [-1, 0, 1]) { const r = new THREE.Mesh(keep(new THREE.BoxGeometry(0.024, len * 0.84, 0.014)), m.rib); r.position.set(k * 0.045, 0, 0.048); g.add(r); }
      const knee = new THREE.Mesh(keep(new THREE.BoxGeometry(0.13, 0.1, 0.11)), m.pad); knee.position.set(0, len / 2 - 0.05, 0.012); g.add(knee);
      void side; fit(bones[kn], g, mid.clone().addScaledVector(mFwd, 0.062).addScaledVector(mUp, 0.07), kQ);
      // the pad's long axis is up in the model frame; the bone's shin leans a little, but the pad is tied on and follows the bone
    }
  }
  // the head: a helmet with a grille for a batter, a cap for the others
  const headC = at(p0.head, 0, 0.145, 0.0);
  if (look.kind === 'batter') {
    const g = new THREE.Group(), r = 0.158; g.scale.setScalar(1 / HEAD_SCALE);
    const dome = new THREE.Mesh(keep(new THREE.SphereGeometry(r, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.56)), m.helm); dome.scale.set(1, 1.02, 1.12); g.add(dome);
    const peak = new THREE.Mesh(keep(new THREE.BoxGeometry(0.2, 0.012, 0.1)), m.helm); peak.position.set(0, r * 0.28, 0.16); peak.rotation.x = 0.12; g.add(peak);
    for (const s of [-1, 1]) { const ear = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.075, 0.075, 0.014, 18)), m.helm); ear.rotation.z = Math.PI / 2; ear.position.set(s * (r * 0.97), -0.02, 0.0); g.add(ear); }
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.0042, 0.0042, 0.27, 6)), m.bar); b.rotation.z = Math.PI / 2; b.position.set(0, 0.075 - i * 0.045, 0.162 - Math.abs(i - 1.2) * 0.01); g.add(b); }
    for (const x of [-0.07, 0, 0.07]) { const b = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.0042, 0.0042, 0.17, 6)), m.bar); b.position.set(x, -0.0, 0.168); g.add(b); }
    fit(bones.head, g, headC, bindQ);
  } else {
    const g = new THREE.Group(), r = 0.152; g.scale.setScalar(1 / HEAD_SCALE);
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
      void off; const H = world(hip), j = mid(H, f.p, L.thigh, L.shin, level(f.dir).addScaledVector(UP, 0.15));
      aim(hip, kn, j.m.clone().sub(H)); aim(kn, an, j.end.clone().sub(j.m));
      const fl = level(f.dir); frame(fl, UP, an); frame(fl, UP, to);
    }
    // arms
    for (const [sh, el, wr, hand, side] of [['shL', 'elL', 'wrL', s.handL, 1], ['shR', 'elR', 'wrR', s.handR, -1]] as const) {
      const S = world(sh), lat = new THREE.Vector3().crossVectors(UP, cf).multiplyScalar(side), j = mid(S, hand, L.up, L.fore, UP.clone().multiplyScalar(-(s.elbow ?? 1)).addScaledVector(lat, 0.55).addScaledVector(cf, -0.3));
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
    root, look, scale, height, hipOffset, legLen: { thigh: L.thigh, shin: L.shin }, ankleH, armLen: { up: L.up, fore: L.fore }, pose, bat, setBat,
    joint: (n) => world(({ shoulderL: 'shL', shoulderR: 'shR', head: 'head', wristL: 'wrL', wristR: 'wrR', pelvis: 'pelvis', ankleL: 'anL', ankleR: 'anR' } as const)[n]),
    dispose: () => { owned.forEach((o) => o.dispose()); model.traverse((o) => { const mm = o as THREE.SkinnedMesh; if (mm.isSkinnedMesh) { mm.geometry.dispose(); (mm.material as THREE.Material).dispose(); } }); },
  };
}
