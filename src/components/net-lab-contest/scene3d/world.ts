// The ground as three.js objects: outfield, pitch, creases at real size, rope, stands, sky, stumps and bails, ball, players, lights.
// Built once per scene from a few parameters. Units are metres and the frame is three's (see scene/frame.ts for the map from the engine's).
import * as THREE from 'three';
import { BALL_RADIUS, POPPING_CREASE_OFFSET, STUMP_HALF_WIDTH, STUMP_HEIGHT, STUMPS_Y_BATTER, STUMPS_Y_BOWLER, INNER_RING_RADIUS } from '@/lib/net-lab/contest/constants';
import { toWorld } from '@/lib/net-lab/contest/scene/frame';
import type { Tier } from '@/lib/net-lab/contest/scene/tier';
import { PITCH_L, PITCH_W, blobMap, grassMaps, leatherMap, pitchMaps, skyMap, standsMap, woodMap } from './textures';

export type WorldOpts = { boundary: number; tier: Exclude<Tier, 'still'>; shadowHalf: number; shadowCenter: [number, number] };
export type Stumps = { group: THREE.Group; bails: THREE.Mesh[]; bailHome: THREE.Vector3[]; stumps: THREE.Mesh[] };
export type World = { scene: THREE.Scene; sun: THREE.DirectionalLight; stumpsBatter: Stumps; stumpsBowler: Stumps; dispose: () => void; fog: THREE.Fog };

const std = (color: number | string, rough = 0.8, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const shadowed = <T extends THREE.Object3D>(o: T, cast = true, receive = false): T => { o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = cast; m.receiveShadow = receive; } }); return o; };

function stripeGrass(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        // mowing stripes: wide soft bands running along the pitch, a little lighter and darker; no hard edges and no marks
        float band = smoothstep(-0.5, 0.5, sin(vWP.x * 3.14159265 / 4.5));
        float lum = mix(0.92, 1.07, band);
        float far = smoothstep(55.0, 120.0, length(vWP.xz));
        diffuseColor.rgb *= lum * mix(1.0, 0.86, far);`);
  };
}

function line(w: number, l: number, x: number, z: number, mat: THREE.Material, y = 0.012) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), mat);
  m.position.set(x, y, z); m.receiveShadow = true; return m;
}

export function makeStumps(wood: THREE.Texture, blob: THREE.Texture): Stumps {
  const group = new THREE.Group(), r = 0.0187, gap = (STUMP_HALF_WIDTH * 2 - 2 * r) / 2;
  const mat = new THREE.MeshStandardMaterial({ map: wood, color: 0xfff6e0, roughness: 0.55 });
  const stumps = [-gap, 0, gap].map((x) => {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r, STUMP_HEIGHT, 20), mat);
    s.position.set(x, STUMP_HEIGHT / 2, 0); group.add(s); return s;
  });
  const bailMat = new THREE.MeshStandardMaterial({ map: wood, color: 0xfff2d2, roughness: 0.5 });
  const bails: THREE.Mesh[] = [], bailHome: THREE.Vector3[] = [];
  for (const x of [-gap / 2, gap / 2]) {
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.0072, 0.1, 4, 10).rotateZ(Math.PI / 2), bailMat);
    b.position.set(x, STUMP_HEIGHT + 0.006, 0); group.add(b); bails.push(b); bailHome.push(b.position.clone());
  }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blob, transparent: true, opacity: 0.55, depthWrite: false }));
  shadow.position.y = 0.014; group.add(shadow);
  shadowed(group, true, false);
  return { group, bails, bailHome, stumps };
}

export function makeBall(scale = 1): THREE.Group {
  const g = new THREE.Group(), r = BALL_RADIUS;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 24), new THREE.MeshStandardMaterial({ map: leatherMap(), roughness: 0.38, metalness: 0.02 }));
  g.add(ball);
  const ridge = new THREE.Mesh(new THREE.TorusGeometry(r * 1.0, 0.0016, 8, 96), std(0x8e1a1c, 0.5));
  g.add(ridge);
  for (const off of [-0.0026, 0.0026]) {
    const st = new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(r * r - off * off) * 1.002, 0.00075, 6, 96), std(0xe9dcb8, 0.7));
    st.position.z = off; g.add(st);
  }
  g.scale.setScalar(scale); shadowed(g, true, false); return g;
}

const skin = ['#C9936B', '#A8744F', '#8A5A3B', '#6B4430', '#D8A982'];
export type PlayerKind = 'fielder' | 'keeper' | 'bowler' | 'batter';

const Y = new THREE.Vector3(0, 1, 0);
function limb(g: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, mat: THREE.Material, seg = 8) {
  const len = a.distanceTo(b), m = new THREE.Mesh(new THREE.CylinderGeometry(rb, ra, len, seg), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize()); g.add(m); return m;
}
const ball = (g: THREE.Group, p: THREE.Vector3, r: number, mat: THREE.Material, sy = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), mat); m.position.copy(p); m.scale.y = sy; g.add(m); return m; };
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A low-poly player, lit and shaded, jointed and posed for the job. Faces +Z. About 1.8 m tall. */
export function makePlayer(kind: PlayerKind, seed = 0): THREE.Group {
  const g = new THREE.Group(), tone = skin[seed % skin.length], hair = [0x1a1410, 0x2a1d14, 0x3b2a1c, 0x0f0c0a][seed % 4];
  const shirt = std(0xf4f1e6, 0.88), trou = std(0xefece0, 0.9), boot = std(0x1b1d26, 0.55), flesh = std(tone, 0.72), padM = std(0xf1eee4, 0.7), cap = std(kind === 'keeper' ? 0x2b6d8c : 0x1f3a82, 0.8);
  const keeper = kind === 'keeper', bat = kind === 'batter';
  const hipY = keeper ? 0.58 : bat ? 0.84 : 0.88, lean = keeper ? 0.34 : bat ? 0.2 : 0.12;
  const hipZ = keeper ? -0.02 : 0, shY = hipY + 0.52 * Math.cos(lean), shZ = hipZ + 0.52 * Math.sin(lean);
  for (const s of [-1, 1]) {
    const hip = v(s * 0.1, hipY, hipZ), knee = v(s * (keeper ? 0.17 : 0.12), hipY * 0.52, keeper ? 0.3 : bat ? 0.1 : 0.06), ankle = v(s * (keeper ? 0.15 : 0.12), 0.08, keeper ? 0.08 : 0.02);
    limb(g, hip, knee, 0.088, 0.066, trou); limb(g, knee, ankle, 0.062, 0.05, trou);
    const bt = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.075, 0.28), boot); bt.position.set(s * 0.12, 0.038, ankle.z + 0.07); g.add(bt);
    if (keeper || bat) { const pad = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.46, 0.085), padM); pad.position.copy(knee.clone().add(ankle).multiplyScalar(0.5)).add(v(0, 0.0, 0.075)); pad.quaternion.setFromUnitVectors(Y, knee.clone().sub(ankle).normalize()); g.add(pad);
      for (const k of [-1, 0, 1]) { const rib = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.4, 0.012), std(0xd9d5c6, 0.8)); rib.position.copy(pad.position).add(v(k * 0.04, 0, 0.047)); rib.quaternion.copy(pad.quaternion); g.add(rib); } }
  }
  const hip = v(0, hipY, hipZ), sh = v(0, shY, shZ);
  const torso = limb(g, hip, sh, 0.165, 0.2, shirt, 12); torso.scale.z = 0.68;
  ball(g, v(0, hipY + 0.02, hipZ), 0.17, trou, 0.5);
  const neck = v(0, shY + 0.07, shZ + 0.02), head = v(0, shY + 0.2, shZ + 0.05 + lean * 0.12);
  limb(g, sh, neck, 0.055, 0.048, flesh); ball(g, head, 0.105, flesh, 1.13);
  ball(g, head.clone().add(v(0, 0.045, -0.02)), 0.108, std(hair, 0.9), 0.9);
  if (bat) {
    const hel = ball(g, head.clone().add(v(0, 0.03, 0)), 0.13, std(0x1c2c5e, 0.4), 1.05); hel.geometry.dispose(); hel.geometry = new THREE.SphereGeometry(0.128, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const peak = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.09), std(0x1c2c5e, 0.4)); peak.position.copy(head).add(v(0, 0.05, 0.12)); g.add(peak);
    for (let i = 0; i < 3; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.008, 0.008), std(0x2a2f3d, 0.3, 0.6)); bar.position.copy(head).add(v(0, -0.0 - i * 0.03, 0.125)); g.add(bar); }
  } else {
    ball(g, head.clone().add(v(0, 0.06, -0.005)), 0.116, cap, 0.62);
    const peak = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.01, 0.085), cap); peak.position.copy(head).add(v(0, 0.045, 0.115)); peak.rotation.x = 0.2; g.add(peak);
  }
  for (const s of [-1, 1]) {
    const sp = v(s * 0.205, shY - 0.03, shZ), el = bat ? v(s * 0.26, shY - 0.27, shZ + 0.12) : keeper ? v(s * 0.24, shY - 0.3, shZ + 0.2) : v(s * 0.25, shY - 0.27, shZ + 0.06);
    const hd = bat ? v(s * 0.06 + 0.05, shY - 0.46, shZ + 0.3) : keeper ? v(s * 0.13, 0.28, 0.62) : v(s * 0.2, shY - 0.52, shZ + 0.2);
    ball(g, sp, 0.07, shirt); limb(g, sp, el, 0.055, 0.047, shirt); limb(g, el, hd, 0.045, 0.038, flesh); ball(g, hd, keeper ? 0.085 : 0.05, keeper ? std(0xc7b682, 0.75) : bat ? std(0xf2efe4, 0.8) : flesh, keeper ? 1.0 : 1);
  }
  if (bat) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.84, 0.045), std(0xd9bc82, 0.55)); b.position.set(0.11, 0.42, 0.34); b.rotation.x = -0.08; g.add(b); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 8), std(0x2a2a2a, 0.8)); hd.position.set(0.11, 0.99, 0.32); g.add(hd); }
  g.userData.height = 1.8;
  return shadowed(g, true, false);
}

/** A bowler's front boot for the no-ball close-up: about a size 9 (30 cm), white leather upper on a dark sole, laces, sock and trouser cuff. Toe points to -Z. */
export function makeBoot(): THREE.Group {
  const g = new THREE.Group(), upper = std(0xf3f0e7, 0.5), sole = std(0x14161e, 0.75), lace = std(0xffffff, 0.8);
  const outline = (len: number, wd: number) => {
    const s = new THREE.Shape(), l = len / 2, w = wd / 2;
    s.moveTo(-w * 0.55, -l); s.bezierCurveTo(w * 0.7, -l, w * 0.9, -l * 0.55, w, -l * 0.05); s.bezierCurveTo(w * 1.05, l * 0.55, w * 0.8, l, w * 0.15, l); s.bezierCurveTo(-w * 0.5, l, -w * 0.9, l * 0.9, -w * 0.88, l * 0.4); s.bezierCurveTo(-w * 0.75, -l * 0.1, -w * 1.05, -l * 0.5, -w * 0.55, -l);
    return s;
  };
  const soleGeo = new THREE.ExtrudeGeometry(outline(0.31, 0.112), { depth: 0.024, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 14 }).rotateX(Math.PI / 2).translate(0, 0.026, 0);
  g.add(new THREE.Mesh(soleGeo, sole));
  const vamp = new THREE.Mesh(new THREE.ExtrudeGeometry(outline(0.28, 0.1), { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.024, bevelSegments: 4, curveSegments: 14 }).rotateX(Math.PI / 2).translate(0, 0.082, 0), upper);
  vamp.scale.set(1, 1, 1); g.add(vamp);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.05, 0.075, 16), upper); collar.position.set(0, 0.125, 0.095); g.add(collar);
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.11), std(0xe9e5d8, 0.6)); tongue.position.set(0, 0.112, 0.01); tongue.rotation.x = 0.35; g.add(tongue);
  for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.004, 0.006), lace); l.position.set(0, 0.116 - i * 0.0025, -0.07 + i * 0.026); l.rotation.x = 0.35; g.add(l); }
  const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.1, 16), std(0xf6f3ea, 0.92)); sock.position.set(0, 0.2, 0.1); g.add(sock);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.066, 0.75, 24), std(0xe9e5d6, 0.92)); leg.position.set(0, 0.56, 0.1); leg.rotation.x = -0.1; leg.scale.z = 0.92; g.add(leg);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.011, 8, 28), std(0xdedacb, 0.95)); cuff.rotation.x = Math.PI / 2; cuff.position.set(0, 0.196, 0.098); g.add(cuff);
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.62, 0.004), std(0xcfcab9, 0.95)); seam.position.set(0.063, 0.58, 0.1); seam.rotation.x = -0.1; g.add(seam);
  return shadowed(g, true, false);
}

export function buildWorld(o: WorldOpts): World {
  const scene = new THREE.Scene(), R = o.boundary;
  const grass = grassMaps(), pitch = pitchMaps(), wood = woodMap(), blob = blobMap(), sky = skyMap(), stands = standsMap();
  const disposables: Array<{ dispose: () => void }> = [grass.map, grass.normalMap, pitch.map, pitch.normalMap, pitch.roughnessMap, wood, blob, sky, stands];

  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false, depthWrite: false }));
  dome.rotation.y = 0; scene.add(dome);
  const fog = new THREE.Fog(0xcfe0ea, 60, 380); scene.fog = fog;

  const field = new THREE.Mesh(new THREE.CircleGeometry(R + 48, 96).rotateX(-Math.PI / 2), (() => {
    const m = new THREE.MeshStandardMaterial({ map: grass.map, normalMap: grass.normalMap, roughness: 0.96, normalScale: new THREE.Vector2(0.6, 0.6) });
    const rep = ((R + 48) * 2) / 4; grass.map.repeat.set(rep, rep); grass.normalMap.repeat.set(rep, rep); stripeGrass(m); return m;
  })());
  field.receiveShadow = true; scene.add(field);
  const beyond = new THREE.Mesh(new THREE.CircleGeometry(900, 48).rotateX(-Math.PI / 2), std(0x2d4a28, 1)); beyond.position.y = -0.2; scene.add(beyond);

  const rope = new THREE.Mesh(new THREE.TorusGeometry(R, 0.07, 8, 160).rotateX(Math.PI / 2), std(0xf3f0e4, 0.6)); rope.position.y = 0.075; scene.add(rope);
  // the 30-yard circle: a faint white dashed ring (the only line on the outfield)
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf2f0e6, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.62, 0.11).rotateX(-Math.PI / 2), dashMat, 132), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < 132; i++) { const a = (i / 132) * Math.PI * 2; e.set(0, -a, 0); q.setFromEuler(e); mtx.compose(new THREE.Vector3(Math.cos(a) * INNER_RING_RADIUS, 0.014, Math.sin(a) * INNER_RING_RADIUS), q, new THREE.Vector3(1, 1, 1)); dash.setMatrixAt(i, mtx); }
  scene.add(dash);

  const ring = new THREE.Mesh(new THREE.CylinderGeometry(R + 24, R + 24, 9, 128, 1, true), new THREE.MeshBasicMaterial({ map: stands, side: THREE.BackSide, fog: true }));
  stands.repeat.set(6, 1); ring.position.y = 4.6; scene.add(ring);
  const lip = new THREE.Mesh(new THREE.CylinderGeometry(R + 23.8, R + 20, 0.8, 128, 1, true), std(0x1a2030, 0.9)); lip.material.side = THREE.BackSide; lip.position.y = 0.4; scene.add(lip);

  const pm = new THREE.MeshStandardMaterial({ map: pitch.map, normalMap: pitch.normalMap, roughnessMap: pitch.roughnessMap, roughness: 1, normalScale: new THREE.Vector2(0.9, 0.9) });
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(PITCH_W, PITCH_L).rotateX(-Math.PI / 2), pm); strip.position.y = 0.006; strip.receiveShadow = true; scene.add(strip);

  const paint = new THREE.MeshStandardMaterial({ color: 0xf8f6ec, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const W = 0.05, [, , zBat] = toWorld(0, STUMPS_Y_BATTER), [, , zBow] = toWorld(0, STUMPS_Y_BOWLER);
  for (const [zS, dir] of [[zBat, 1], [zBow, -1]] as const) {
    const zPop = zS + dir * POPPING_CREASE_OFFSET;
    scene.add(line(3.66, W, 0, zPop, paint));                                  // popping crease, 3.66 m long
    scene.add(line(2.64, W, 0, zS, paint));                                    // bowling crease, 2.64 m long
    for (const s of [-1, 1]) {
      scene.add(line(W, POPPING_CREASE_OFFSET * 2, s * 1.32, zS + dir * 0 , paint));          // return creases, 1.22 m either side of the bowling crease
    }
  }

  const bat = makeStumps(wood, blob), bow = makeStumps(wood, blob);
  bat.group.position.set(0, 0, zBat); bow.group.position.set(0, 0, zBow); scene.add(bat.group, bow.group);

  scene.add(new THREE.HemisphereLight(0xc4dcf2, 0x56743f, 1.45));
  const sun = new THREE.DirectionalLight(0xfff0d8, 3.1);
  scene.add(sun, sun.target);
  sun.castShadow = o.tier === 'full' || o.tier === 'lite';
  const size = o.tier === 'full' ? 2048 : 1024, h = o.shadowHalf;
  sun.shadow.mapSize.set(size, size);
  Object.assign(sun.shadow.camera, { left: -h, right: h, top: h, bottom: -h, near: 1, far: 220 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  sun.position.set(o.shadowCenter[0] - 46, 50, o.shadowCenter[1] + 10); sun.target.position.set(o.shadowCenter[0], 0, o.shadowCenter[1]);

  return { scene, sun, stumpsBatter: bat, stumpsBowler: bow, fog, dispose: () => { disposables.forEach((d) => d.dispose()); scene.traverse((m) => { const mesh = m as THREE.Mesh; mesh.geometry?.dispose?.(); }); } };
}
