'use client';

// The 3D replay: the player's clip as a figure standing in a cricket ground (outfield with mowing stripes, the
// square, pitch, creases, stumps, rope and a graded horizon), never an empty void. Drag to turn, scroll to zoom.

import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GROUND, creaseLines, stumpPositions, type P3, type V3 } from '@/lib/replay/ground';
import { batFor, type Pose } from '@/lib/replay/figure';
import { playbackSeconds, pose33Clip } from '@/lib/replay/motion-source';
import { landmarkError, retargetPose } from '@/lib/replay/retarget';
import type { ReplayData } from '@/lib/replay/clip';

// Ink, Cream and Cherry are from the V6 palette; the kit is cricket whites.
const SKIN = '#B9805C', WHITES = '#F2EEE3', PADS = '#E4DFD0', INK = '#0A1024', CHERRY = '#D0112B', WILLOW = '#D9B77E', SHOE = '#1B2238';

function stripedGrass(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#2F6A33' : '#377537'; g.fillRect(0, i * 32, 256, 32); }
  // Fine grain so the turf reads as grass rather than flat colour (a fixed pattern, not derived from any data)
  for (let n = 0; n < 2600; n++) { const x = (n * 73) % 256, y = (n * 151) % 256; g.fillStyle = n % 2 ? 'rgba(20,60,25,0.16)' : 'rgba(120,170,90,0.10)'; g.fillRect(x, y, 1, 3); }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 5);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function skyTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#0E1412'); grad.addColorStop(0.62, '#1B2823'); grad.addColorStop(1, '#2A3A33');
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Dry clay with a slightly darker, worn centre line. A fixed procedural pattern: it carries no measurement. */
function pitchTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#BFAE86'; g.fillRect(0, 0, 128, 512);
  const wear = g.createLinearGradient(0, 0, 128, 0);
  wear.addColorStop(0, 'rgba(120,100,70,0)'); wear.addColorStop(0.5, 'rgba(120,100,70,0.28)'); wear.addColorStop(1, 'rgba(120,100,70,0)');
  g.fillStyle = wear; g.fillRect(0, 0, 128, 512);
  for (let n = 0; n < 1800; n++) { g.fillStyle = n % 2 ? 'rgba(90,75,50,0.10)' : 'rgba(235,225,200,0.10)'; g.fillRect((n * 37) % 128, (n * 91) % 512, 2, 1); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

const mat = (color: string, rough = 0.9) => new THREE.MeshStandardMaterial({ color, roughness: rough });

function buildGround(): THREE.Group {
  const g = new THREE.Group();
  const outfield = new THREE.Mesh(new THREE.CircleGeometry(GROUND.boundaryRadius + 30, 96), new THREE.MeshStandardMaterial({ map: stripedGrass(), roughness: 1 }));
  outfield.rotation.x = -Math.PI / 2; outfield.receiveShadow = true; g.add(outfield);

  const square = new THREE.Mesh(new THREE.PlaneGeometry(GROUND.squareSize, GROUND.squareSize), mat('#3E8440'));
  square.rotation.x = -Math.PI / 2; square.position.y = 0.004; square.receiveShadow = true; g.add(square);

  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(GROUND.pitchWidth, GROUND.pitchLength + 2.4), new THREE.MeshStandardMaterial({ map: pitchTexture(), roughness: 1 }));
  pitch.rotation.x = -Math.PI / 2; pitch.position.y = 0.008; pitch.receiveShadow = true; g.add(pitch);

  const white = mat('#ffffff', 0.6);
  for (const [x1, z1, x2, z2] of creaseLines()) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.05, len), white);
    line.rotation.x = -Math.PI / 2; line.rotation.z = Math.atan2(x2 - x1, z2 - z1) * -1;
    line.position.set((x1 + x2) / 2, 0.012, (z1 + z2) / 2); g.add(line);
  }

  const wood = mat('#e8d9a8', 0.7);
  for (const [x, z] of stumpPositions()) {
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, GROUND.stumpHeight, 10), wood);
    stump.position.set(x, GROUND.stumpHeight / 2, z); stump.castShadow = true; g.add(stump);
  }
  for (const z of [-GROUND.pitchLength / 2, GROUND.pitchLength / 2]) for (const dx of [-0.057, 0.057]) {
    const bail = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 8), wood);
    bail.rotation.z = Math.PI / 2; bail.position.set(dx, GROUND.stumpHeight + 0.01, z); g.add(bail);
  }

  const rope = new THREE.Mesh(new THREE.TorusGeometry(GROUND.boundaryRadius, 0.05, 8, 160), mat('#f4f4f4', 0.7));
  rope.rotation.x = Math.PI / 2; rope.position.y = 0.05; g.add(rope);

  // No pavilion, stands, sight screen or trees: a practice and sports-science view keeps only the turf, the pitch and its markings.
  return g;
}

const up = new THREE.Vector3(0, 1, 0);
const v = (p: V3) => new THREE.Vector3(p.x, p.y, p.z);
const mid = (a: V3, b: V3): V3 => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 });

/** A soft round shadow under the feet, so the player sits on the grass even where the sun's shadow is thin. */
function blobShadow(): THREE.Mesh {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,.45)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.016;
  return m;
}

type Limb = { mesh: THREE.Mesh; a: number; b: number; ends: [THREE.Mesh, THREE.Mesh] };

/** A shaded body: tapered limbs with rounded joints, a torso and pelvis, a head with a helmet, gloves, shoes and a bat. */
function buildBody() {
  const group = new THREE.Group();
  const std = (color: string, rough = 0.75) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
  const skin = std(SKIN, 0.6), whites = std(WHITES, 0.85), pads = std(PADS, 0.8), ink = std(INK, 0.5), cherry = std(CHERRY, 0.55), shoe = std(SHOE, 0.6);
  const add = <T extends THREE.Object3D>(o: T) => { o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { c.castShadow = true; c.receiveShadow = true; } }); group.add(o); return o; };
  const ball = (r: number, m: THREE.Material) => add(new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m)) as THREE.Mesh;

  const limbs: Limb[] = [];
  const limb = (a: number, b: number, ra: number, rb: number, m: THREE.Material) => {
    const mesh = add(new THREE.Mesh(new THREE.CylinderGeometry(rb, ra, 1, 14), m)) as THREE.Mesh;
    limbs.push({ mesh, a, b, ends: [ball(ra, m), ball(rb, m)] });
  };
  for (const [hip, knee, ankle, heel, toe] of [[23, 25, 27, 29, 31], [24, 26, 28, 30, 32]]) {
    limb(hip, knee, 0.085, 0.066, whites); limb(knee, ankle, 0.078, 0.062, pads); limb(ankle, toe, 0.05, 0.042, shoe); limb(ankle, heel, 0.05, 0.045, shoe);
  }
  for (const [sh, el, wr] of [[11, 13, 15], [12, 14, 16]]) { limb(sh, el, 0.05, 0.043, whites); limb(el, wr, 0.042, 0.034, skin); }

  const torso = add(new THREE.Mesh(new THREE.CylinderGeometry(1, 0.78, 1, 24), whites)) as THREE.Mesh;
  const pelvis = add(new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), whites)) as THREE.Mesh;
  const neck = add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1, 12), skin)) as THREE.Mesh;
  const head = ball(0.105, skin);
  const helmet = add(new THREE.Mesh(new THREE.SphereGeometry(0.122, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), ink)) as THREE.Mesh;
  const peak = add(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.012, 0.09), ink)) as THREE.Mesh;
  const grille = [0.02, 0.0, -0.02].map(() => add(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.006, 0.006), std('#9AA3AD', 0.35))) as THREE.Mesh);
  const gloves = [ball(0.055, cherry), ball(0.055, cherry)];

  const bat = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.6, 0.042), std(WILLOW, 0.55));
  blade.position.y = -0.3; // the blade hangs from the shoulder
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.27, 10), ink);
  handle.position.y = 0.135;
  bat.add(blade, handle); add(bat);

  const basis = (m: THREE.Mesh, origin: V3, upAxis: THREE.Vector3, across: THREE.Vector3, sx: number, sy: number, sz: number) => {
    const yA = upAxis.clone().normalize();
    let xA = across.clone().sub(yA.clone().multiplyScalar(across.dot(yA)));
    if (xA.lengthSq() < 1e-6) xA = new THREE.Vector3(1, 0, 0);
    xA.normalize();
    const zA = new THREE.Vector3().crossVectors(xA, yA).normalize();
    m.position.copy(v(origin));
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, yA, zA));
    m.scale.set(sx, sy, sz);
    return zA;
  };

  const update = (p: Pose) => {
    for (const l of limbs) {
      const A = v(p[l.a]), B = v(p[l.b]), d = B.clone().sub(A), len = Math.max(d.length(), 0.001);
      l.mesh.position.copy(A).addScaledVector(d, 0.5);
      l.mesh.scale.set(1, len, 1);
      l.mesh.quaternion.setFromUnitVectors(up, d.clone().normalize());
      l.ends[0].position.copy(A); l.ends[1].position.copy(B);
    }
    const shoulders = mid(p[11], p[12]), hips = mid(p[23], p[24]);
    const across = v(p[11]).sub(v(p[12]));
    const shoulderW = across.length();
    const spine = v(shoulders).sub(v(hips));
    basis(torso, mid(shoulders, hips), spine, across, shoulderW / 2 + 0.03, Math.max(spine.length(), 0.05), 0.115);
    basis(pelvis, hips, spine, v(p[23]).sub(v(p[24])), v(p[23]).sub(v(p[24])).length() / 2 + 0.045, 0.1, 0.12);
    const ears = mid(p[7], p[8]);
    const headC = { x: ears.x, y: ears.y + 0.02, z: ears.z };
    neck.position.copy(v(mid(shoulders, headC))); neck.scale.set(1, Math.max(v(headC).distanceTo(v(shoulders)), 0.02), 1);
    neck.quaternion.setFromUnitVectors(up, v(headC).sub(v(shoulders)).normalize());
    head.position.copy(v(headC));
    helmet.position.copy(v({ x: headC.x, y: headC.y + 0.012, z: headC.z }));
    const face = v(p[0]).sub(v(ears)); face.y = 0; if (face.lengthSq() < 1e-6) face.set(0, 0, 1); face.normalize();
    peak.position.copy(v(headC)).addScaledVector(face, 0.115).add(new THREE.Vector3(0, 0.025, 0));
    peak.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), face);
    grille.forEach((bar, k) => { bar.position.copy(v(headC)).addScaledVector(face, 0.118).add(new THREE.Vector3(0, -0.01 - k * 0.032, 0)); bar.quaternion.copy(peak.quaternion); });
    gloves[0].position.copy(v(mid(p[15], p[19]))); gloves[1].position.copy(v(mid(p[16], p[20])));
    const held = batFor(p);
    // Presentation only: the estimated bat sits on the body's centre line, so the pads hide it. Place it on the pad faces.
    const fwd = v(retargetPose(p).chestFwd);
    const h = { x: held.shoulder.x + fwd.x * 0.16, y: held.shoulder.y, z: held.shoulder.z + fwd.z * 0.16 };
    const toe = { x: held.toe.x + fwd.x * 0.16, y: held.toe.y, z: held.toe.z + fwd.z * 0.16 };
    const dir = v(toe).sub(v(h)).normalize();
    const faceDir = new THREE.Vector3(0, 0, 1);
    const yA = dir.clone().negate(); // blade hangs along -y of the bat group, so +y points back up the handle
    let zA = faceDir.clone().sub(yA.clone().multiplyScalar(faceDir.dot(yA)));
    if (zA.lengthSq() < 1e-6) zA = new THREE.Vector3(1, 0, 0);
    zA.normalize();
    const xA = new THREE.Vector3().crossVectors(yA, zA).normalize();
    bat.position.copy(v(h));
    bat.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, yA, zA));
  };
  return { group, update };
}

/** Two poses blended: t = 0 is a, t = 1 is b. */
const blend = (a: Pose, b: Pose, t: number): Pose => a.map((p, i) => ({ x: p.x + (b[i].x - p.x) * t, y: p.y + (b[i].y - p.y) * t, z: p.z + (b[i].z - p.z) * t }));

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * The 3D replay. `positionRef` is how far through the clip we are (0..1); it is kept in a ref by the page so the 2D
 * and 3D views stay at the same moment without re-rendering anything. The scene stays built while `visible` is false.
 */

/** Realistic figure unless the device says it cannot carry it (low memory) or it is asked for lite. Lite is the primitive body, kept as the fallback. */
function wantRealistic(): boolean {
  try {
    const asked = process.env.NODE_ENV !== 'production' ? new URLSearchParams(window.location.search).get('figure') : null;
    if (asked === 'lite') return false;
    if (asked === 'realistic') return true;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    return !(typeof mem === 'number' && mem < 3);
  } catch { return true; }
}

export function CricketGround3D({ data, positionRef, visible }: { data: ReplayData; positionRef: MutableRefObject<number>; visible: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const clip = useMemo(() => pose33Clip(data), [data.world, data.hand, data.span]);
  const poses = useMemo(() => clip.frames.map((f) => f.joints as Pose), [clip]);
  const state = useRef<{ playing: boolean; visible: boolean; wake: () => void; draw?: (p: number) => void }>({ playing: false, visible, wake: () => {} });
  const [playing, setPlaying] = useState(false);
  const [unavailable, setUnavailable] = useState<null | 'webgl' | 'context'>(null);
  const [position, setPosition] = useState(0);
  const [wasVisible, setWasVisible] = useState(visible);
  // Leaving the 3D view pauses it; coming back, it waits to be played again.
  if (wasVisible !== visible) { setWasVisible(visible); if (!visible) setPlaying(false); }
  const seconds = playbackSeconds(clip);

  useEffect(() => {
    const el = host.current;
    const s0 = state.current;
    if (!el || !poses.length) return;
    const width = () => el.clientWidth || 640;
    const height = () => Math.max(320, Math.round(width() * 0.62));
    // No WebGL (hardware acceleration off, a blocked graphics driver, too many open contexts) must not crash the page or leave a
    // loading skeleton for ever: the viewer says so and the 2D view beside it carries on. Nothing about the scene changes.
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { queueMicrotask(() => setUnavailable('webgl')); return; }
    // A lost context is often restored by the browser within a moment (preventDefault allows that and three.js re-uploads everything), so the panel
    // is only shown if it has not come back after a few seconds.
    let lostTimer = 0;
    const onContextLost = (e: Event) => { e.preventDefault(); window.clearTimeout(lostTimer); lostTimer = window.setTimeout(() => setUnavailable('context'), 4000); };
    const onContextRestored = () => { window.clearTimeout(lostTimer); };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);
    // Ordinary phones: a lower pixel ratio and shadow map keep the replay smooth
    const small = window.innerWidth < 600;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setSize(width(), height());
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = skyTexture();
    scene.fog = new THREE.Fog('#2A3A33', 24, 95);
    scene.add(new THREE.HemisphereLight('#E4ECF2', '#3C5E38', 1.05));
    const sun = new THREE.DirectionalLight('#FFF6E4', 2.05);
    sun.position.set(-24, 40, 18); sun.castShadow = true;
    sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    sun.shadow.radius = 4;
    Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 });
    scene.add(sun);
    scene.add(buildGround());

    // The batter stands at the popping crease at the striker's end, side-on, facing down the pitch towards the bowler.
    const crease = GROUND.pitchLength / 2 - GROUND.poppingCreaseFromStumps + 0.15;
    const stand = new THREE.Group();
    stand.position.set(0, 0, crease);
    stand.rotation.y = Math.PI; // the player's +z is towards the bowler, who is at -z
    scene.add(stand);
    const body = buildBody();
    stand.add(body.group);
    const shadow = blobShadow();
    stand.add(shadow);

    // The realistic human (the rigged model already in the repository) is a presentation layer over the same pose: `retargetPose` only reads it.
    // The primitive body stays built and is the fallback while the model loads, if it fails, or on a device that asks for lite.
    type RigFig = import('@/components/net-lab-contest/scene3d/rig').Figure;
    let figure: RigFig | null = null, alive = true, worstMm = 0;
    const loadStart = performance.now();
    const w3 = (p: V3) => new THREE.Vector3(p.x, p.y, p.z).applyMatrix4(stand.matrixWorld);
    const d3 = (p: V3) => new THREE.Vector3(p.x, p.y, p.z).transformDirection(stand.matrixWorld);
    const dev = process.env.NODE_ENV !== 'production';
    let current: Pose = poses[0];
    const drawFigure = (pose: Pose) => {
      if (!figure) return;
      const t = retargetPose(pose);
      figure.pose({
        pelvis: w3(t.pelvis).setY(t.pelvis.y - figure.hipOffset.l.y), pelvisFwd: d3(t.pelvisFwd), chestFwd: d3(t.chestFwd), lean: t.lean, headDir: d3(t.headDir),
        footL: { p: w3(t.footL.p), dir: d3(t.footL.dir) }, footR: { p: w3(t.footR.p), dir: d3(t.footR.dir) }, handL: w3(t.handL), handR: w3(t.handR),
        kneeL: w3(t.kneeL), kneeR: w3(t.kneeR), elbowL: w3(t.elbowL), elbowR: w3(t.elbowR),
      });
      // Presentation only: keep the estimated bat on the pad faces so a stance is readable. Grip-to-toe direction is unchanged.
      const hold = d3(t.chestFwd).multiplyScalar(0.16);
      figure.setBat(w3(t.bat.grip).add(hold), w3(t.bat.toe).add(hold), d3(t.bat.face));
      if (dev) {
        // how far the rigged joints sit from the supported landmarks they follow (a check on the presentation, never an input to anything)
        const e = landmarkError([[figure.joint('wristL'), w3(t.handL)], [figure.joint('wristR'), w3(t.handR)], [figure.joint('ankleL'), w3(t.footL.p)], [figure.joint('ankleR'), w3(t.footR.p)]].map(([a, b]) => [{ x: a.x, y: a.y, z: a.z }, { x: b.x, y: b.y, z: b.z }] as [V3, V3]));
        worstMm = Math.max(worstMm, Math.round(e.max * 1000));
        el.dataset.landmarkErrMm = String(worstMm);
      }
    };
    const draw = (p: number) => {
      const f = clamp01(p) * (poses.length - 1);
      const i = Math.min(Math.floor(f), poses.length - 1), j = Math.min(i + 1, poses.length - 1);
      current = i === j ? poses[i] : blend(poses[i], poses[j], f - i);
      body.update(current);
      drawFigure(current);
    };
    if (wantRealistic()) {
      void import('@/components/net-lab-contest/scene3d/rig').then(async (rig) => {
        const tpl = await rig.loadRig();
        if (!alive) return;
        const h = Math.min(1.95, Math.max(1.3, retargetPose(poses[0]).height));
        figure = rig.createFigure(tpl, { skin: SKIN, cap: 0x1b2a5c, kind: 'batter', scale: h / 1.8, boot: 0x1b2238 });
        stand.updateMatrixWorld(true);
        scene.add(figure.root);
        body.group.visible = false;
        if (dev) el.dataset.figure = `realistic:${Math.round(performance.now() - loadStart)}ms`;
        drawFigure(current);
      }).catch(() => { if (dev) el.dataset.figure = 'lite:model-unavailable'; });
    } else if (dev) el.dataset.figure = 'lite';
    draw(clamp01(positionRef.current));

    const camera = new THREE.PerspectiveCamera(38, width() / height(), 0.1, 400);
    // Front three-quarter from the bowler's side: a square side view shows only the bat edge, and the pads hide it.
    camera.position.set(1.72, 1.46, crease - 3.28);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0.04, 0.9, crease);
    controls.enableDamping = true; controls.minDistance = 2; controls.maxDistance = 45; controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.update();

    const onResize = () => { if (!el.clientWidth) return; renderer.setSize(width(), height()); camera.aspect = width() / height(); camera.updateProjectionMatrix(); };
    window.addEventListener('resize', onResize);

    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      const s = state.current;
      if (!s.visible) { raf = 0; return; } // stops while hidden; wake() starts it again
      raf = requestAnimationFrame(tick);
      if (s.playing) {
        const next = positionRef.current + (now - last) / (seconds * 1000);
        positionRef.current = next >= 1 ? 0 : next;
        draw(positionRef.current);
        setPosition(positionRef.current);
      }
      last = now;
      controls.update();
      renderer.render(scene, camera);
      if (dev) el.dataset.renderInfo = `${renderer.info.render.triangles}t/${renderer.info.render.calls}c`;
    };
    s0.draw = draw;
    s0.wake = () => {
      if (raf) return;
      onResize(); last = performance.now(); draw(clamp01(positionRef.current));
      raf = requestAnimationFrame((t) => { setPosition(clamp01(positionRef.current)); tick(t); });
    };
    if (s0.visible) s0.wake();

    return () => {
      alive = false; figure?.dispose();
      cancelAnimationFrame(raf);
      s0.wake = () => {}; s0.draw = undefined;
      window.removeEventListener('resize', onResize);
      controls.dispose();
      scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); const mt = m.material as THREE.Material | THREE.Material[] | undefined; if (mt) (Array.isArray(mt) ? mt : [mt]).forEach((x) => x.dispose()); });
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored); window.clearTimeout(lostTimer);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [poses, seconds, positionRef]);

  // Hidden: stop drawing but keep the scene. Shown again: pick up the position the 2D view left us at.
  useEffect(() => {
    state.current.visible = visible;
    if (visible) state.current.wake();
  }, [visible]);
  useEffect(() => { state.current.playing = playing; }, [playing]);

  const seek = (n: number) => { positionRef.current = n; setPosition(n); state.current.draw?.(n); };

  if (unavailable) {
    return (
      <div role="status" data-replay-unavailable={unavailable} style={{ width: '100%', minHeight: 200, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 8, padding: '24px 20px', borderRadius: 10, background: '#101211', color: '#F5F4EF' }}>
        <strong style={{ fontSize: 16 }}>3D replay unavailable on this device</strong>
        <span style={{ fontSize: 14, lineHeight: 1.5, color: 'rgba(245,244,239,0.75)' }}>
          {unavailable === 'context' ? 'The graphics context was lost, often because the browser ran short of memory.' : 'This browser cannot start WebGL, which the 3D view needs.'} Your analysis and the 2D view are not affected. Try another browser, turn on hardware acceleration, or reload the page.
        </span>
      </div>
    );
  }

  return (
    <div style={{ width: '100%' }}>
      <div ref={host} role="img" aria-label="3D replay of your clip on a cricket ground. Drag to turn the view." style={{ width: '100%', minHeight: 320, aspectRatio: '1 / 0.62', borderRadius: 10, overflow: 'hidden', background: '#101211', touchAction: 'none' }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 }}>
        <button type="button" onClick={() => setPlaying((p) => !p)} style={{ minHeight: 44, minWidth: 84, padding: '0 22px', borderRadius: 999, border: 'none', background: '#C6FF1A', color: '#0A1024', fontWeight: 800, cursor: 'pointer' }}>{playing ? 'Pause' : 'Play'}</button>
        <input aria-label="Position in the clip" type="range" min={0} max={1000} value={Math.round(position * 1000)} onChange={(e) => seek(Number(e.target.value) / 1000)} style={{ flex: 1, accentColor: '#C6FF1A' }} />
      </div>
      <p style={{ margin: '8px 0 0', fontSize: 12, lineHeight: 1.45, color: 'rgba(245,244,239,0.7)' }}>Drag to turn, pinch or scroll to zoom. This 3D view is estimated from your video. It is not motion capture, and the ground and kit are for context only.</p>
    </div>
  );
}
