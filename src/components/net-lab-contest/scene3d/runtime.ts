// The live 3D scene: one renderer, the world from world.ts, and a "director" per kind of view (the Hawk-Eye review, the ground replay, the
// field setter, the crease close-up). Renders on demand: a still view draws once, an animation draws every frame until it settles.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { BALL_RADIUS, POPPING_CREASE_Y_BOWLER, STUMP_HALF_WIDTH, STUMP_HEIGHT, STUMPS_Y_BATTER, STUMPS_Y_BOWLER } from '@/lib/net-lab/contest/constants';
import { groundCamFor, groundHit, lerpCam, project, smooth, topCamFor, type Cam } from '@/lib/net-lab/contest/scene/camera';
import { toWorld, fromWorld, type V3 } from '@/lib/net-lab/contest/scene/frame';
import { impactLabel } from '@/lib/net-lab/contest/impact';
import { SEQ_TOTAL_LBW, SEQ_TOTAL_SIMPLE, along, camAt, creaseStillCam, drsPt, batterSideCam, batterStillCam, drsStillCam, lbwSequence, prog, simpleSequence, type Pt, type ShotId } from '@/lib/net-lab/contest/scene/sequence';
import { pixelRatio, type Tier } from '@/lib/net-lab/contest/scene/tier';
import type { BallCall, Field, ReviewVerdict } from '@/lib/net-lab/contest/types';
import { drsTrack } from '@/lib/net-lab/contest/view';
import { blobMap } from './textures';
import { buildWorld, makeBall, makeBoot, makePlayer, type PlayerKind, type World } from './world';
import { createFigure, loadRig, type Figure, type Template } from './rig';
import { LEAD_IN, type BodyMotion } from '@/lib/net-lab/contest/body';
import { applyBatter, applyBodyBatter, planBody, type BodyPlan, batterLbw, batterShot, lbwTime, roleOut } from './players';
import { collidersFor, stanceFor, type Stance } from '@/lib/net-lab/contest/scene/stance';

export type SceneMode = 'ground' | 'drs' | 'setter' | 'crease';
export type ShotLine = { points: Pt[]; runs: number; outcome: string; label?: string };
export type RuntimeProps = {
  mode: SceneMode; tier: Exclude<Tier, 'still'>; boundary: number;
  field?: Field | null; shots?: ShotLine[]; single?: boolean; highlightId?: string; labels?: boolean;
  call?: Pick<BallCall, 'outcome' | 'review' | 'evidence'> | null; wide?: { off: number; leg: number };
  marginM?: number | null; topDown?: boolean; activeId?: string | null;
  /** A fixed moment in seconds: draws that one frame and stops (stills, tests, reduced motion). Undefined plays. */
  seek?: number; reduced?: boolean;
  /** Draw the empty scene (no ball, path, markers or people): used to pre-render the stills. */
  bare?: boolean;
  /** The batter's hand and, for allowed people, GVHMR's body motion for the LBW batter (else the pose-based batter plays) */
  hand?: 'RHB' | 'LHB'; body?: BodyMotion | null; ownMotion?: boolean; /** a fixed view for a still: behind the bowler */ camera?: 'behind' | 'side-on';
};
export type SeqState = { t: number; total: number; shot: ShotId | null; pitching: boolean; impact: boolean; wicket: boolean; done: boolean };
export type Label = { id: string; text: string; x: number; y: number; on: boolean };
export type Callbacks = { onState?: (s: SeqState) => void; onLabels?: (l: Label[]) => void; onReady?: () => void; onLost?: () => void };
export type Runtime = {
  update: (p: Partial<RuntimeProps>) => void; skip: () => void; replay: () => void; dispose: () => void;
  grab: (nx: number, ny: number) => string | null; drag: (nx: number, ny: number) => { id: string; x: number; y: number } | null; drop: () => void;
  cam: () => Cam;
};

const INK = 0x0a1024, LIME = 0xc6ff1a, PINK = 0xf8509a, CHERRY = 0xd0112b, CREAM = 0xf0e2be;
export const verdictColour = (v: ReviewVerdict | undefined) => (v === 'out' ? CHERRY : v === 'umpires-call' ? CREAM : LIME);
const colourFor = (s: { runs: number; outcome: string }) => (['bowled', 'caught', 'lbw'].includes(s.outcome) ? CHERRY : s.runs >= 4 ? PINK : s.runs > 0 ? LIME : CREAM);
const W = (p: { x: number; y: number; z: number }) => new THREE.Vector3(...toWorld(p.x, p.y, p.z));
const glow = (c: number, e = 0.7, o = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: e, roughness: 0.45, transparent: o < 1, opacity: o, depthWrite: o >= 1 });

function tube(points: Pt[], radius: number, mat: THREE.Material, segments = 72): THREE.Mesh | null {
  if (points.length < 2) return null;
  const curve = new THREE.CatmullRomCurve3(points.map(W), false, 'centripetal');
  const g = new THREE.TubeGeometry(curve, segments, radius, 10, false);
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.castShadow = false;
  m.userData.count = g.index!.count; m.userData.segments = segments;
  return m;
}
/** Show the first fraction of a tube. */
const reveal = (m: THREE.Mesh | null, f: number, from = 0) => {
  if (!m) return;
  const segs = m.userData.segments as number, per = (m.userData.count as number) / segs, k = Math.max(0, Math.min(segs, Math.ceil(f * segs))), k0 = Math.floor(from * segs);
  m.geometry.setDrawRange(k0 * per | 0, Math.max(0, k - k0) * per | 0); m.visible = f > 0.002 && k > k0;
};
const ringMesh = (inner: number, outer: number, c: number, flat = true) => {
  const m = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 40), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
  if (flat) m.rotation.x = -Math.PI / 2; return m;
};
const disc = (r: number, c: number, flat = true) => {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 36), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, transparent: true, opacity: 0.96, depthWrite: false }));
  if (flat) m.rotation.x = -Math.PI / 2; return m;
};

export function createRuntime(host: HTMLElement, canvas: HTMLCanvasElement, initial: RuntimeProps, cb: Callbacks): Runtime | null {
  let props = { ...initial };
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: initial.tier === 'lite', alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }); } catch { return null; }
  const gl = renderer.getContext();
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cb.onLost?.(); });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const wide = props.mode === 'ground' || props.mode === 'setter';
  const R = props.boundary;
  const shadowHalf = wide ? R * 1.06 : props.mode === 'crease' ? 5 : 15;
  const world: World = buildWorld({ boundary: R, tier: props.tier, shadowHalf, shadowCenter: props.mode === 'crease' ? [0, toWorld(0, STUMPS_Y_BOWLER - 1.2)[2]] : [0, 0] });
  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 1600);
  let composer: EffectComposer | null = null, bloom: UnrealBloomPass | null = null;
  let w = 1, h = 1;
  const content = new THREE.Group(); world.scene.add(content);
  const dynamic = new THREE.Group(); world.scene.add(dynamic);
  const blob = blobMap();

  const setupComposer = () => {
    if (props.tier !== 'full') return;
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(world.scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.16, 0.55, 0.92);
    composer.addPass(bloom); composer.addPass(new OutputPass());
  };

  // ── Camera ────────────────────────────────────────────────────────────────────────────────────────────────────────
  let cam: Cam = { pos: [0, 5, -20], target: [0, 0, 0], fov: 40, aspect: 1 };
  const groundCam = (steep: number, aspect: number) => groundCamFor(R, steep, aspect);
  const topCam = (aspect: number) => topCamFor(R, aspect);
  /** The broadcast ground camera; for one shot it leans in towards where the ball went so the flight and the ball are easy to follow. */
  const shotCam = (aspect: number): Cam => {
    const base = groundCam(36, aspect), one = props.single && props.shots?.length === 1 ? props.shots[0] : null;
    const e = one?.points[one.points.length - 1];
    if (!e) return base;
    const reach = Math.min(1, Math.max(0.5, Math.hypot(e.x, e.y + 10) / (R * 0.95)));
    const tx = e.x * 0.45, ty = (e.y - 10) * 0.35 + R * 0.06, target = toWorld(tx, ty, 0);
    const k = reach * 0.78, pos: V3 = [target[0] + (base.pos[0] - base.target[0]) * k, target[1] + (base.pos[1] - base.target[1]) * k, target[2] + (base.pos[2] - base.target[2]) * k];
    return { ...base, pos, target };
  };
  const applyCam = (c: Cam) => {
    cam = c; camera.fov = c.fov; camera.aspect = c.aspect; camera.position.set(...c.pos);
    const top = Math.abs(c.target[1] - c.pos[1]) > Math.hypot(c.target[0] - c.pos[0], c.target[2] - c.pos[2]) * 400;
    camera.up.set(0, top ? 0 : 1, top ? 1 : 0); camera.lookAt(...c.target); camera.updateProjectionMatrix();
    const dist = Math.hypot(c.pos[0] - c.target[0], c.pos[1] - c.target[1], c.pos[2] - c.target[2]);
    world.fog.near = Math.max(60, dist * 0.9); world.fog.far = Math.max(380, dist * 0.9 + 320);
  };

  // ── Players and field ────────────────────────────────────────────────────────────────────────────────────────────
  type Person = { g: THREE.Group; ring: THREE.Mesh; kind: PlayerKind; fig: Figure | null };
  const people = new Map<string, Person>();
  const peopleScale = wide ? Math.max(1, R / 19) : 1;
  // The rigged human loads once, in the background; until it is there (or if it cannot load) the low-poly player stands in
  let tpl: Template | null = null, rigDone = false;
  const SKIN = ['#C9936B', '#A8744F', '#8A5A3B', '#6B4430', '#D8A982'];
  const makePerson = (kind: PlayerKind, seed: number, scale = peopleScale): { g: THREE.Group; fig: Figure | null } => {
    if (tpl) { try { const fig = createFigure(tpl, { skin: SKIN[seed % SKIN.length], cap: kind === 'keeper' ? 0x2b6d8c : 0x1f3a82, kind, scale }); return { g: fig.root, fig }; } catch { /* the stand-in below */ } }
    const g = makePlayer(kind, seed); g.scale.setScalar(scale); return { g, fig: null };
  };
  let batter: { g: THREE.Group; fig: Figure | null } | null = null;
  const creaseStance = stanceFor(null, null);
  const releasePeople = () => { for (const [, p] of people) { dynamic.remove(p.g); p.fig?.dispose(); } people.clear(); if (batter) { dynamic.remove(batter.g); batter.fig?.dispose(); batter = null; } };
  const syncField = () => {
    const f = props.field, ids = new Set((f?.fielders ?? []).map((x) => x.id));
    for (const [id, p] of people) if (!ids.has(id)) { dynamic.remove(p.g); p.fig?.dispose(); people.delete(id); }
    (f?.fielders ?? []).forEach((fd, i) => {
      let p = people.get(fd.id);
      if (!p) {
        const made = makePerson(fd.role as PlayerKind, i + 2);
        const ring = ringMesh(0.9, 1.15, CREAM); ring.material = new THREE.MeshBasicMaterial({ color: CREAM, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide }); (ring as THREE.Mesh).position.y = 0.05;
        made.g.add(ring); people.set(fd.id, p = { g: made.g, ring: ring as THREE.Mesh, kind: fd.role as PlayerKind, fig: made.fig }); dynamic.add(made.g);
      }
      const [X, , Z] = toWorld(fd.x, fd.y);
      if (p.fig) {
        const face = fd.role === 'keeper' ? { x: 0, y: 1 } : { x: -fd.x, y: STUMPS_Y_BATTER - fd.y };
        p.fig.pose(roleOut(p.fig, fd.role === 'keeper' ? 'keeper' : fd.role === 'bowler' ? 'bowler' : 'fielder', { x: fd.x, y: fd.y }, face, peopleScale));
        p.ring.position.set(X, 0.05, Z); p.ring.scale.setScalar(peopleScale);
      } else {
        p.g.position.set(X, 0, Z);
        const bx = 0, bz = toWorld(0, STUMPS_Y_BATTER)[2];
        p.g.rotation.y = fd.role === 'keeper' ? Math.PI : Math.atan2(bx - X, bz - Z); // the keeper faces the bowler, from behind the stumps
      }
      const m = p.ring.material as THREE.MeshBasicMaterial, on = props.mode === 'setter';
      m.opacity = on ? (props.activeId === fd.id ? 0.95 : 0.55) : fd.id === props.highlightId ? 0.95 : 0; m.color.setHex(props.activeId === fd.id || fd.id === props.highlightId ? (props.mode === 'setter' ? LIME : CHERRY) : CREAM);
    });
    // the batter: the crease stance, side-on, until a shot is being played (poseShots) or an LBW is being reviewed (the review's own batter)
    if (!batter) { batter = makePerson('batter', 1); dynamic.add(batter.g); }
    batter.g.visible = props.mode !== 'drs';
    if (batter.fig) applyBatter(batter.fig, batterLbw(batter.fig, creaseStance, { back: 0, stride: 0 }));
    else { const [bx2, , bz2] = toWorld(0.35, STUMPS_Y_BATTER + 1.0); batter.g.position.set(bx2, 0, bz2); batter.g.rotation.y = 0.35; }
  };

  // ── Directors ────────────────────────────────────────────────────────────────────────────────────────────────────
  let state: SeqState = { t: 0, total: 0, shot: null, pitching: false, impact: false, wicket: false, done: false };
  let seqBall: THREE.Group | null = null;
  let drsBatter: { g: THREE.Group; fig: Figure | null } | null = null, drsStance: Stance = creaseStance, drsBody: BodyPlan | null = null;
  let tracked: { pre: THREE.Mesh | null; post: THREE.Mesh | null; proj: THREE.Mesh | null; seq: ReturnType<typeof lbwSequence>; simple: boolean; markers: { pitch: THREE.Object3D; impact: THREE.Object3D; end: THREE.Object3D; zone: THREE.Object3D; padBatter: THREE.Group; ghost: THREE.Mesh; verdict: { p: ReviewVerdict | undefined; i: ReviewVerdict | undefined; w: ReviewVerdict | undefined } }; mode: string } | null = null;
  type ShotBall = { pts: Pt[]; tube: THREE.Mesh | null; ball: THREE.Group; shadow: THREE.Mesh; end: THREE.Object3D };
  let shotAnim: { balls: ShotBall[] } | null = null;

  const clear = (g: THREE.Group) => { while (g.children.length) { const c = g.children[0]; g.remove(c); c.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); }); } };

  const buildDrs = () => {
    clear(content); tracked = null; seqBall = null;
    const c = props.call; if (!c) return;
    const track = drsTrack(c, !!props.ownMotion); if (!track) return;
    // a played shot or a leave gets the full review sequence too (side-on at the impact), without a pad to stop the ball
    const simple = track.mode !== 'lbw' && track.mode !== 'bat' && track.mode !== 'leave';
    // the batter's stance: from the tracked pose when there is one, else the crease; the pad is where the ball met it, and it stops the ball
    const impG = track.impact ? drsPt(track.impact) : null;
    drsStance = simple ? creaseStance : stanceFor(track.impactSource === 'pose' && impG ? { frontAnkle: { x: impG.x, y: impG.y }, frontKnee: null, confidence: 1 } : null, impG);
    const seq = simple ? simpleSequence(track) : lbwSequence(track, track.mode === 'lbw' ? collidersFor(drsStance) : []);
    const pre = tube(seq.path.pre, 0.026, glow(PINK, 0.55), 72), post = tube(seq.path.post, 0.026, glow(PINK, 0.55), 72);
    const proj = seq.path.projected.length ? tube(seq.path.projected, 0.045, glow(LIME, 1.1, 0.62), 48) : null;
    for (const m of [pre, post, proj]) if (m) content.add(m);
    const rv = c.review, bounce = seq.path.pre[seq.path.pre.length - 1], impactPt = seq.path.post[seq.path.post.length - 1];
    const pitch = new THREE.Group(); pitch.add(disc(0.11, verdictColour(rv?.pitching.verdict)), ringMesh(0.13, 0.158, 0xffffff)); pitch.position.copy(W({ x: bounce?.x ?? 0, y: bounce?.y ?? 0, z: 0.018 })); content.add(pitch);
    const impact = new THREE.Group(); impact.add(disc(0.055, verdictColour(rv?.impact.verdict), false), ringMesh(0.065, 0.082, 0xffffff, false));
    if (impactPt) impact.position.copy(W({ x: impactPt.x, y: impactPt.y - 0.03, z: impactPt.z })); content.add(impact);
    const end = new THREE.Group(), wk = rv?.wicket;
    end.add(disc(0.04, verdictColour(wk?.verdict), false), ringMesh(0.048, 0.062, 0xffffff, false));
    const wPt = seq.path.projected[seq.path.projected.length - 1] ?? (track.end ? { x: track.end.x, y: STUMPS_Y_BATTER, z: track.end.h } : null);
    if (wPt) end.position.copy(W({ x: wPt.x, y: STUMPS_Y_BATTER - 0.03, z: wPt.z })); content.add(end);
    const zone = new THREE.Group();
    if (rv) {
      const col = verdictColour(wk?.verdict), plane = new THREE.Mesh(new THREE.PlaneGeometry(STUMP_HALF_WIDTH * 2, STUMP_HEIGHT), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.17, side: THREE.DoubleSide, depthWrite: false }));
      plane.position.y = STUMP_HEIGHT / 2;
      const edge = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector3(a * STUMP_HALF_WIDTH, b * STUMP_HEIGHT, 0))), new THREE.LineBasicMaterial({ color: col }));
      zone.add(plane, edge); zone.position.set(0, 0, toWorld(0, STUMPS_Y_BATTER)[2] - 0.06); content.add(zone);
    }
    // the batter, standing so that the pad is where the ball met it
    drsBatter = makePerson('batter', 3, 1);
    if (!drsBatter.fig && impactPt) { const [X, , Z] = toWorld(impactPt.x, impactPt.y, 0); drsBatter.g.position.set(X, 0, Z - 0.24); }
    const padBatter = drsBatter.g; content.add(padBatter);
    // GVHMR's motion when it was sent and is usable; any trouble (a bad frame, a missing bone) and the pose-based batter plays instead
    drsBody = null;
    if (!simple && drsBatter.fig && props.body) { try { const [bx, by, bz] = impG ? toWorld(impG.x, impG.y, impG.z) : [0, 0, 0]; drsBody = planBody(drsBatter.fig, props.body, props.hand ?? 'RHB', drsStance, impG && track.mode !== 'lbw' ? { x: bx, y: by, z: bz } : null, track.mode === 'bat'); host.dataset.batGap = drsBody.batGap == null ? '' : drsBody.batGap.toFixed(3); } catch { drsBody = null; } }
    // wide guides
    if (track.mode === 'wide' && props.wide) {
      for (const [x, col] of [[props.wide.off, LIME], [-props.wide.leg, LIME]] as const) {
        const [X] = toWorld(x, 0), len = 20.12, mid = 0;
        const l = new THREE.Mesh(new THREE.PlaneGeometry(0.06, len).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, depthWrite: false }));
        l.position.set(X, 0.02, mid); content.add(l);
      }
    }
    const ghost = new THREE.Mesh(new THREE.SphereGeometry(BALL_RADIUS, 20, 12), glow(LIME, 0.8, 0.6)); content.add(ghost);
    seqBall = makeBall(1); content.add(seqBall);
    tracked = { pre, post, proj, seq, simple, markers: { pitch, impact, end, zone, padBatter, ghost, verdict: { p: rv?.pitching.verdict, i: rv?.impact.verdict, w: wk?.verdict } }, mode: track.mode };
    world.stumpsBatter.group.visible = true;
  };

  const poseDrs = (tRaw: number) => {
    if (!tracked) return;
    // a clip-driven batter gets a lead-in before the ball is released (stance, trigger movement); the sequence itself starts after it
    const lead = drsBody ? LEAD_IN : 0, t = Math.max(0, tRaw - lead);
    const { seq, markers: m, simple } = tracked, ev = seq.events;
    const sh = camAt(seq.shots, t, w / h), id = sh.shot.id;
    applyCam(props.camera === 'side-on' ? batterSideCam(w / h, props.hand === 'LHB' ? -1 : 1) : props.camera === 'behind' ? batterStillCam(w / h) : sh.cam);
    const { pre, post, projected } = seq.path;
    // the tracked part grows with the ball; shot two replays the rise to the pad
    const preU = simple ? prog(t, 0.05, ev.pitching) : id === 'behind' ? prog(t, 0.05, ev.pitching) : 1;
    reveal(tracked.pre, preU, !simple && id === 'settle' ? 0.6 : 0);
    const postStart = simple ? ev.pitching : 1.4, postEnd = simple ? ev.impact : 2.1;
    const postU = simple ? prog(t, postStart, postEnd) : id === 'behind' ? 0 : id === 'side' ? prog(t, postStart, postEnd) : 1;
    reveal(tracked.post, postU);
    reveal(tracked.proj, simple ? 0 : id === 'stumps' ? prog(t, 2.6, ev.stumps) : id === 'settle' ? 1 : 0);
    let bp: Pt | null = null;
    if (id === 'behind' && preU < 1) bp = along(pre, preU);
    else if (id === 'behind' || (simple && postU <= 0)) bp = pre[pre.length - 1] ?? null;
    else if (postU > 0 && postU < 1 || (id === 'side' && postU <= 1)) bp = along(post, postU);
    else if (simple) bp = along(post, 1);
    if (!simple && (id === 'stumps' || id === 'settle')) bp = null;
    if (seqBall) { seqBall.visible = !!bp && (simple ? t < ev.stumps + 0.2 || true : id === 'behind' || id === 'side'); if (bp) seqBall.position.copy(W(bp)); }
    const pitched = simple ? t >= ev.pitching : id !== 'behind' || t >= ev.pitching;
    m.pitch.visible = pitched; m.impact.visible = !simple && (id === 'settle' || id === 'stumps' || (id === 'side' && t >= ev.impact));
    const showEnd = !simple ? (id === 'settle' || (id === 'stumps' && t >= ev.stumps)) : false;
    m.end.visible = showEnd; m.zone.visible = !simple && (id === 'stumps' || id === 'settle');
    m.ghost.visible = !simple && id === 'stumps' && t < ev.stumps; if (m.ghost.visible && projected.length) m.ghost.position.copy(W(along(projected, prog(t, 2.6, ev.stumps))));
    m.padBatter.visible = !simple;
    if (!simple && drsBatter?.fig) {
      let done = false;
      if (drsBody) { try { applyBodyBatter(drsBatter.fig, drsBody, tRaw - lead, ev.impact); done = true; } catch { drsBody = null; } }
      // for someone on this ball's own motion there is no stock swing: with nothing read the batter simply holds his tracked stance
      if (!done) applyBatter(drsBatter.fig, batterLbw(drsBatter.fig, drsStance, lbwTime(props.ownMotion ? 0 : t, ev.impact), 1));
    }
    // the bails go when the ball hits the wickets (bowled, or the review's projection hitting): they leave along the ball's line and fall under gravity
    const st = world.stumpsBatter, wv = m.verdict.w, hit = (tracked.mode === 'bowled' || (tracked.mode === 'lbw' && (wv === 'out' || wv === 'umpires-call'))) && t > ev.stumps;
    const tail = (tracked.mode === 'lbw' ? projected : post).slice(-2), dirG = tail.length === 2 ? { x: tail[1].x - tail[0].x, y: tail[1].y - tail[0].y } : { x: 0, y: -1 }, dl = Math.hypot(dirG.x, dirG.y) || 1;
    const dirW = new THREE.Vector3(-dirG.x / dl, 0, dirG.y / dl);
    st.bails.forEach((b, i) => {
      if (!hit) { b.position.copy(st.bailHome[i]); b.rotation.set(0, 0, 0); return; }
      const dt = t - ev.stumps, sgn = i ? 1 : -1, v0 = dirW.clone().multiplyScalar(1.7 + 0.3 * i).add(new THREE.Vector3(sgn * 0.5 * -1 * 0.7, 1.9 + 0.35 * i, 0));
      const home = st.bailHome[i], g = 9.81, tLand = (v0.y + Math.sqrt(v0.y * v0.y + 2 * g * (home.y - 0.012))) / g;
      // one bounce at 35 per cent, then it rolls to rest
      const bt = Math.max(0, dt - tLand), vy1 = 0.35 * (g * tLand - v0.y), air = Math.min(dt, tLand), roll = bt > 0 ? Math.exp(-bt * 2.2) : 1;
      const y = dt <= tLand ? home.y + v0.y * dt - 0.5 * g * dt * dt : Math.max(0.012, vy1 * Math.min(bt, 2 * vy1 / g) - 0.5 * g * Math.min(bt, 2 * vy1 / g) ** 2 + 0.012);
      const hz = air + (bt > 0 ? (1 - roll) / 2.2 * 0.5 : 0);
      b.position.set(home.x + v0.x * hz, y, home.z + v0.z * hz);
      const spin = Math.min(dt, tLand + 0.2); b.rotation.set(spin * 7 * sgn, spin * 4, spin * 9);
    });
    const next: SeqState = { t, total: seq.total, shot: id, pitching: pitched, impact: !simple && (id === 'settle' || id === 'stumps' || (id === 'side' && t >= ev.impact)), wicket: !simple && (id === 'settle' || (id === 'stumps' && t >= ev.stumps)), done: t >= seq.total - 1e-6 };
    if (next.shot !== state.shot || next.pitching !== state.pitching || next.impact !== state.impact || next.wicket !== state.wicket || next.done !== state.done) { state = next; cb.onState?.(next); } else state = next;
  };

  const buildShots = () => {
    clear(content); shotAnim = null;
    const lines = props.shots ?? [], single = props.single ?? lines.length === 1;
    const balls: ShotBall[] = [];
    for (const s of lines) {
      if (s.points.length < 2) continue;
      const col = colourFor(s), rad = single ? 0.16 : 0.1;
      const tb = tube(s.points, rad, glow(col, 0.55, single ? 1 : 0.9), Math.min(90, s.points.length * 3));
      if (tb) content.add(tb);
      const ball = makeBall(single ? 4 : 3); const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blob, transparent: true, opacity: 0.55, depthWrite: false })); shadow.position.y = 0.03;
      const end = new THREE.Group(), last = s.points[s.points.length - 1];
      end.add(disc(single ? 0.7 : 0.45, col), ringMesh(single ? 0.85 : 0.55, single ? 1.1 : 0.7, 0xffffff)); end.position.copy(W({ x: last.x, y: last.y, z: 0.05 }));
      if (!single) end.children.forEach((c) => { (c as THREE.Mesh).scale.setScalar(1); });
      content.add(ball, shadow, end); balls.push({ pts: s.points, tube: tb, ball, shadow, end });
    }
    shotAnim = { balls };
  };
  const poseShots = (t: number) => {
    if (!shotAnim) return;
    const sl = props.shots ?? [];
    if (batter?.fig && sl.length === 1 && sl[0].points.length > 1) { const pp = sl[0].points, c0 = pp[0], c1 = pp[Math.min(pp.length - 1, 3)]; applyBatter(batter.fig, batterShot(batter.fig, creaseStance, c0, { x: c1.x - c0.x, y: c1.y - c0.y }, t - 0.05)); }
    const u = props.single === false || (props.shots?.length ?? 0) > 1 ? 1 : prog(t, 0.15, 2.5);
    for (const b of shotAnim.balls) {
      reveal(b.tube, u);
      const p = along(b.pts, u), n = b.ball.scale.x;
      b.ball.position.copy(W(p)); b.ball.rotation.set(t * 14, t * 9, 0);
      b.shadow.position.set(...toWorld(p.x, p.y, 0.03)); const s = 0.9 + p.z * 0.35; b.shadow.scale.set(s, 1, s);
      (b.shadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0.2, 0.6 - p.z * 0.04);
      b.end.visible = u >= 1; b.ball.visible = (props.shots?.length ?? 0) === 1; b.shadow.visible = b.ball.visible; void n;
    }
    const next: SeqState = { t, total: 2.6, shot: null, pitching: false, impact: false, wicket: false, done: u >= 1 };
    if (next.done !== state.done) { state = next; cb.onState?.(next); } else state = next;
  };

  const buildCrease = () => {
    clear(content);
    const b = makeBoot(), m = props.marginM ?? 0, creaseY = POPPING_CREASE_Y_BOWLER, toeY = creaseY + m + 0.02;
    // the boot points at the batter (-y); its toe is the long end
    const [X, , Z] = toWorld(0.3, toeY - 0.15); b.position.set(X, 0.006, Z); b.rotation.y = Math.PI; b.scale.setScalar(1);
    content.add(b);
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.012).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: LIME, transparent: true, opacity: 0.95, depthWrite: false }));
    ln.position.set(0, 0.016, toWorld(0, creaseY - 0.0255)[2]); content.add(ln);
    if (props.marginM != null && Math.abs(m) > 0.004) {
      const z0 = toWorld(0, creaseY - 0.0255)[2], z1 = toWorld(0, toeY)[2], xx = toWorld(-0.12, 0)[0];
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.01, Math.abs(z1 - z0)).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: m < 0 ? PINK : LIME, depthWrite: false }));
      bar.position.set(xx, 0.018, (z0 + z1) / 2); content.add(bar);
    }
  };
  const poseCrease = () => {
    applyCam(creaseStillCam(w / h));
  };

  // ── The loop ─────────────────────────────────────────────────────────────────────────────────────────────────────
  let raf = 0, t0 = 0, playing = false, disposed = false, lastLabels = '', slow = 0, frames = 0, tHold = 0;
  const total = () => (props.mode === 'drs' ? (tracked?.seq.total ?? SEQ_TOTAL_LBW) + (drsBody ? LEAD_IN : 0) : 2.6);
  const frame = (tt: number) => {
    if (props.bare && props.mode === 'drs') applyCam(drsStillCam(w / h)); else if (props.mode === 'drs') poseDrs(tt); else if (props.mode === 'ground') { applyCam(shotCam(w / h)); poseShots(tt); }
    else if (props.mode === 'setter') applyCam(props.topDown ? topCam(w / h) : groundCam(46, w / h)); else poseCrease();
    (composer ?? { render: () => renderer.render(world.scene, camera) }).render();
    if (props.labels || props.mode === 'drs') emitLabels();
    if (rigDone) { cb.onReady?.(); cb.onReady = undefined; }
  };
  const emitLabels = () => {
    const out: Label[] = [];
    const imp = props.call?.evidence.impact;
    if (props.mode === 'drs' && tracked && !tracked.simple && imp) {
      const wp = tracked.markers.impact.getWorldPosition(new THREE.Vector3());
      const q = project(cam, [wp.x, wp.y, wp.z]);
      out.push({ id: 'impact', text: `Impact ${impactLabel(imp)}`, x: q ? q.x : 0, y: q ? Math.max(0.06, q.y - 0.08) : 0, on: !!q && state.impact });
    }
    props.field?.fielders.forEach((f) => { if (f.role !== 'fielder' || !f.label) return; const p = project(cam, toWorld(f.x, f.y, 0)); out.push({ id: f.id, text: f.label, x: p ? p.x : 0, y: p ? p.y : 0, on: !!p }); });
    (props.shots ?? []).forEach((s, i) => { if (!s.label) return; const e = s.points[s.points.length - 1]; const p = e && project(cam, toWorld(e.x, e.y, 0.6)); out.push({ id: `s${i}`, text: s.label, x: p ? p.x : 0, y: p ? p.y : 0, on: !!p }); });
    const key = out.map((l) => `${l.id}${l.x.toFixed(3)}${l.y.toFixed(3)}${l.on}`).join('|');
    if (key !== lastLabels) { lastLabels = key; cb.onLabels?.(out); }
  };
  const tick = (now: number) => {
    raf = 0; if (disposed) return;
    const tt = props.seek != null ? props.seek : playing ? Math.min(total(), (now - t0) / 1000) : tHold;
    if (playing && props.seek == null) { tHold = tt; if (tt >= total()) playing = false; }
    if (playing) { frames++; if (frames > 6) { const dt = now - (tick as unknown as { last?: number }).last!; if (dt > 34) slow++; } (tick as unknown as { last?: number }).last = now; }
    frame(tt);
    if (slow > 24 && bloom) { bloom.enabled = false; renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), 1.25)); renderer.setSize(w, h, false); composer?.setSize(w, h); slow = 0; }
    if (playing) raf = requestAnimationFrame(tick);
  };
  const ask = () => { if (!raf && !disposed) raf = requestAnimationFrame(tick); };
  const start = () => {
    tHold = 0; frames = 0; slow = 0;
    if (props.seek != null || props.reduced) { tHold = total(); playing = false; ask(); return; }
    if (props.mode === 'crease' || props.mode === 'setter') { playing = false; ask(); return; }
    playing = true; t0 = performance.now(); raf = raf || requestAnimationFrame(tick);
  };

  const resize = () => {
    const r = host.getBoundingClientRect(); w = Math.max(2, Math.round(r.width)); h = Math.max(2, Math.round(r.height));
    renderer.setPixelRatio(pixelRatio(window.devicePixelRatio || 1, props.tier)); renderer.setSize(w, h, false); composer?.setSize(w, h); bloom?.setSize(w / 2, h / 2);
    // Resizing clears the canvas: draw straight away so it never shows empty while it waits for the next animation frame.
    if (!playing && inited) { if (raf) { cancelAnimationFrame(raf); raf = 0; } tick(performance.now()); } else ask();
  };
  let inited = false;
  const ro = new ResizeObserver(resize); ro.observe(host);
  const vis = new IntersectionObserver((e) => { if (e[0]?.isIntersecting && playing && !raf) { t0 = performance.now() - tHold * 1000; raf = requestAnimationFrame(tick); } });
  vis.observe(host);
  void gl;

  const rebuild = () => {
    if (props.bare) { clear(content); return; }
    if (props.mode === 'drs') buildDrs(); else if (props.mode === 'ground') buildShots(); else if (props.mode === 'crease') buildCrease(); else clear(content);
    syncField();
  };
  resize(); setupComposer(); rebuild(); inited = true; start();
  loadRig().then((t) => { tpl = t; }).catch(() => { /* the stand-in players stay */ }).finally(() => {
    rigDone = true; if (disposed) return;
    if (tpl) { releasePeople(); drsBatter = null; rebuild(); start(); }
    ask();
  });

  // ── Setter: picking and dragging, through the same pinhole maths in every tier ─────────────────────────────────────────
  let held: { id: string; dx: number; dy: number } | null = null;
  const camNow = () => ({ ...cam, aspect: w / h });
  return {
    cam: camNow,
    update(p) {
      const redo = p.call !== undefined || p.shots !== undefined || p.marginM !== undefined || p.wide !== undefined || p.single !== undefined, again = p.seek !== undefined && p.seek !== props.seek;
      props = { ...props, ...p };
      if (redo) { rebuild(); start(); } else { syncField(); if (again) start(); else ask(); }
      if (p.reduced !== undefined && p.reduced) start();
    },
    skip() { playing = false; tHold = total(); ask(); },
    replay() { start(); },
    grab(nx, ny) {
      if (props.mode !== 'setter' || !props.field) return null;
      const c = camNow(); let best: { id: string; d: number; x: number; y: number } | null = null;
      for (const f of props.field.fielders) {
        const s = project(c, toWorld(f.x, f.y, 0.9 * peopleScale * 0.5)); if (!s) continue;
        const d = Math.hypot((s.x - nx) * w, (s.y - ny) * h);
        if (d < 34 && (!best || d < best.d)) best = { id: f.id, d, x: f.x, y: f.y };
      }
      if (!best) return null;
      const g = groundHit(c, nx, ny, 0), gg = g ? fromWorld(g) : [best.x, best.y, 0];
      held = { id: best.id, dx: best.x - gg[0], dy: best.y - gg[1] }; props = { ...props, activeId: best.id }; syncField(); ask(); return best.id;
    },
    drag(nx, ny) {
      if (!held) return null; const g = groundHit(camNow(), nx, ny, 0); if (!g) return null; const gg = fromWorld(g);
      return { id: held.id, x: gg[0] + held.dx, y: gg[1] + held.dy };
    },
    drop() { held = null; props = { ...props, activeId: null }; syncField(); ask(); },
    dispose() {
      disposed = true; releasePeople(); cancelAnimationFrame(raf); ro.disconnect(); vis.disconnect(); world.dispose(); blob.dispose(); composer?.dispose(); renderer.dispose();
    },
  };
}
export { SEQ_TOTAL_LBW, SEQ_TOTAL_SIMPLE, lerpCam, smooth, INK };
