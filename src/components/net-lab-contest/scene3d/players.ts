// What the people in the scene are doing. Everything here is the ground frame (x off side, y towards the bowler, z up) for a RIGHT-hander; a
// left-hander is the same picture mirrored by the scene, so this file only knows one hand. The batter is driven by the stance from
// scene/stance.ts (the crease stance, or where the tracked pose put the front pad) and by the clock of the replay.
import * as THREE from 'three';
import type { Stance } from '@/lib/net-lab/contest/scene/stance';
import { STANCE_WIDTH_M } from '@/lib/net-lab/contest/scene/stance';
import { alignTo, bodyAt, clipTime, lockFeet, mirrorFrame, place, SMPL_HEIGHT_M, type Align, type BodyMotion, type FootFix, type FootSamples } from '@/lib/net-lab/contest/body';
import { G, type Figure, type Foot, type Spec } from './rig';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
export const prog = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a || 1)));
const BAT_LEN = 0.78;                                             // top-hand grip to the toe

type Hand = { G: THREE.Vector3; D: THREE.Vector3; face: THREE.Vector3 };
const nrm = (x: number, y: number, z: number) => V(x, y, z).normalize();
const mixHand = (a: Hand, b: Hand, t: number): Hand => ({ G: a.G.clone().lerp(b.G, t), D: a.D.clone().lerp(b.D, t).normalize(), face: a.face.clone().lerp(b.face, t).normalize() });
/** the bat's grip point for a toe that is on the ground at (tx, ty): the handle leans over to the batter by whatever the reach allows */
const grounded = (gx: number, gy: number, tx: number, ty: number, gz: number): Hand => {
  const dx = tx - gx, dy = ty - gy, h = Math.hypot(dx, dy) || 1, r = Math.sqrt(Math.max(0.0001, BAT_LEN * BAT_LEN - gz * gz));
  return { G: V(gx, gy, gz), D: nrm((dx / h) * r, (dy / h) * r, -gz), face: V(0, 1, 0) };
};

export type BatterTime = {
  /** 0 to 1: the backlift as the ball is released */
  back: number;
  /** 0 to 1: the stride onto the front pad and the bat coming away */
  stride: number;
};

/** The replay's clock turned into the batter's: stance, backlift as the ball is released, stride and pad-up to meet it */
export function lbwTime(t: number, impactAt: number): BatterTime {
  return { back: ease(prog(t, 0.12, Math.max(0.6, impactAt - 1.1))), stride: ease(prog(t, impactAt - 1.2, impactAt - 0.05)) };
}

export type BatterOut = { spec: Spec; bat: Hand; k: number };

/** The batter's body and bat for this moment of an LBW, from the stance (crease or pose) and where the replay is */
export function batterLbw(fig: Figure, st: Stance, tm: BatterTime, k = 1): BatterOut {
  const s = tm.stride, b = tm.back;
  const sep = STANCE_WIDTH_M * k;
  const f0 = st.start.front, b0 = st.start.back, f1 = st.end.front, b1 = st.end.back;
  // feet: the front one steps (a small lift on the way), the back one follows after
  const fp = { x: lerp(f0.x, f1.x, s), y: lerp(f0.y, f1.y, s) }, bs = ease(prog(s, 0.35, 1)), bp = { x: lerp(b0.x, b1.x, bs), y: lerp(b0.y, b1.y, bs) };
  const stepF = Math.sin(Math.PI * Math.min(1, s * 1.0)) * 0.07 * (Math.abs(f1.y - f0.y) > 0.08 ? 1 : 0.25), stepB = Math.sin(Math.PI * bs) * 0.04 * (Math.abs(b1.y - b0.y) > 0.08 ? 1 : 0.25);
  const aH = fig.ankleH;
  // the front foot opens to the bowler as it lands; the back one stays across
  const frontDir = V(lerp(1, 0.55, s), lerp(0.02, 0.83, s), 0).normalize(), backDir = V(1, lerp(0.02, 0.2, s), 0).normalize();
  // the ankle sits behind the middle of the foot, so the toes are ahead of the pad
  const footL: Foot = { p: G(fp.x, fp.y, aH + stepF), dir: G(frontDir.x, frontDir.y, 0).normalize() };
  const footR: Foot = { p: G(bp.x, bp.y, aH + stepB), dir: G(backDir.x, backDir.y, 0).normalize() };
  // pelvis: between the feet, weight on the front one; knees slightly bent (more as the front leg takes the stride)
  const wf = lerp(0.6, 0.68, s), cx = lerp(bp.x, fp.x, wf), cy = lerp(bp.y, fp.y, wf);
  const total = fig.legLen.thigh + fig.legLen.shin, bend = lerp(0.955, 0.925, s);
  const dFront = Math.hypot(fp.x - cx, fp.y - cy), dBack = Math.hypot(bp.x - cx, bp.y - cy), off = Math.hypot(fig.hipOffset.l.x, fig.hipOffset.l.z);
  const hz = Math.sqrt(Math.max(0.04, (bend * total) ** 2 - Math.max(0, Math.max(dFront, dBack) - off) ** 2));
  const hipDrop = fig.hipOffset.l.y;                                // hips are a little below the pelvis joint
  const pelvis = G(cx, cy, aH + hz - hipDrop);
  const open = lerp(0.25, 0.7, s), pf = G(1, open, 0), cfd = G(1, open + 0.2, 0);
  const headDir = G(0.02, 1, -0.07);
  // the bat: grounded behind the back toe, up behind in the backlift, then out of the way (pad-up) or tucked behind the pad (forward defence)
  const x = f0.x, padY = f1.y, backToeY = b0.y;
  const stance = grounded(x + 0.2, f0.y - 0.24, x + 0.3, backToeY - 0.1, 0.72);
  const lift: Hand = { G: V(x + 0.05, f0.y - 0.36, 0.95), D: nrm(0.4, -0.55, 0.5), face: V(0, 1, 0) };
  const padUp: Hand = { G: V(f1.x + 0.28, padY - 0.24, 1.04), D: nrm(0.1, -0.1, 0.99), face: V(0, 1, 0) };
  const defend = grounded(f1.x + 0.1, padY - 0.2, f1.x + 0.16, padY - 0.1, 0.72);
  const end = st.play === 'forward-defence' ? defend : padUp;
  const hand = mixHand(mixHand(stance, lift, b), end, s);
  // the grip comes off the ground when the toe would go through it
  const toe = hand.G.clone().addScaledVector(hand.D, BAT_LEN); if (toe.z < 0.012) hand.G.z += 0.012 - toe.z;
  const wr = (along: number) => G(...(hand.G.clone().addScaledVector(hand.D, along).add(V(0, 0, 0.02)).toArray() as [number, number, number]));
  void sep;
  const spec: Spec = {
    pelvis, pelvisFwd: pf, chestFwd: cfd, lean: lerp(0.3, 0.38, s), headDir,
    footL, footR, handL: wr(-0.02), handR: wr(0.1), elbow: 1,
  };
  return { spec, bat: hand, k };
}

/** Put the figure in the pose and the bat in its hands (the bat follows the top hand as it actually ended up, since the arm can only reach so far) */
export function applyBatter(fig: Figure, out: BatterOut) {
  const hand = out.bat;
  fig.pose(out.spec);
  const gripWorld = fig.joint('wristL').clone().add(V(0, -0.02, 0));
  const dW = G(hand.D.x, hand.D.y, hand.D.z).normalize(), face = G(hand.face.x, hand.face.y, hand.face.z).normalize();
  fig.setBat(gripWorld, gripWorld.clone().addScaledVector(dW, BAT_LEN), face);
}


/** The batter playing a shot: stride and backlift before contact, the bat meeting the ball at `contact`, then the follow-through. `tt` is seconds from contact. */
export function batterShot(fig: Figure, st: Stance, contact: { x: number; y: number; z: number }, dir: { x: number; y: number }, tt: number): BatterOut {
  const d = V(dir.x, dir.y, 0); if (d.lengthSq() < 1e-6) d.set(0, 1, 0); d.normalize();
  const pre = ease(prog(tt, -0.6, 0)), post = ease(prog(tt, 0, 0.85)), lift = ease(prog(tt, -0.9, -0.45));
  const f0 = st.start.front, b0 = st.start.back, fw = Math.max(0, d.y), reach = 0.14 + 0.36 * fw;
  const sv = V(0.3 * d.x, 0.2 + 0.8 * fw, 0).normalize().multiplyScalar(reach);
  const fp = { x: f0.x + sv.x * pre, y: f0.y + sv.y * pre }, bp = { x: b0.x + sv.x * pre * 0.5, y: b0.y + sv.y * pre * 0.55 };
  const aH = fig.ankleH, total = fig.legLen.thigh + fig.legLen.shin;
  const frontDir = V(lerp(1, 0.55, pre), lerp(0.02, 0.8, pre), 0).normalize(), backDir = V(1, lerp(0.02, 0.15, pre), 0).normalize();
  const cx = lerp(bp.x, fp.x, 0.62), cy = lerp(bp.y, fp.y, 0.62);
  const off = Math.hypot(fig.hipOffset.l.x, fig.hipOffset.l.z), dmax = Math.max(Math.hypot(fp.x - cx, fp.y - cy), Math.hypot(bp.x - cx, bp.y - cy));
  const hz = Math.sqrt(Math.max(0.04, (lerp(0.955, 0.9, pre) * total) ** 2 - Math.max(0, dmax - off) ** 2));
  const stanceH = grounded(f0.x + 0.2, f0.y - 0.24, f0.x + 0.3, b0.y - 0.1, 0.72), liftH: Hand = { G: V(f0.x + 0.05, f0.y - 0.36, 0.95), D: nrm(0.4, -0.55, 0.5), face: V(0, 1, 0) };
  const c = { x: Math.min(fp.x + 0.5, Math.max(fp.x - 0.5, contact.x)), y: Math.min(fp.y + 0.62, Math.max(fp.y - 0.1, contact.y)), z: Math.min(1.0, Math.max(0.1, contact.z)) };
  const Dc = nrm(0.1 * d.x, 0.1 * d.y, -1), hitH: Hand = { G: V(c.x, c.y, c.z).addScaledVector(Dc, -0.62), D: Dc, face: d.clone() };
  const finH: Hand = { G: hitH.G.clone().addScaledVector(d, 0.3).add(V(0, 0, 0.5)), D: nrm(-d.x * 0.5, -d.y * 0.5, 0.75), face: d.clone().negate().lerp(V(0, 0, 1), 0.2).normalize() };
  const hand = mixHand(mixHand(mixHand(stanceH, liftH, lift), hitH, pre), finH, post);
  const toe = hand.G.clone().addScaledVector(hand.D, BAT_LEN); if (toe.z < 0.012) hand.G.z += 0.012 - toe.z;
  const wr = (along: number) => G(...(hand.G.clone().addScaledVector(hand.D, along).add(V(0, 0, 0.02)).toArray() as [number, number, number]));
  const open = lerp(0.25, 0.6, Math.max(pre, post) * fw + (1 - fw) * 0.2);
  const spec: Spec = {
    pelvis: G(cx, cy, aH + hz - fig.hipOffset.l.y), pelvisFwd: G(1, open, 0), chestFwd: G(1, open + 0.15 + 0.5 * post * (1 - fw) * -Math.sign(d.x || 1) * 0, 0), lean: lerp(0.3, 0.45, pre) - 0.2 * post, headDir: G(0.02 + 0.6 * post * d.x * 0.5, 1 - 0.1 * post, -0.07),
    footL: { p: G(fp.x, fp.y, aH + 0.05 * Math.sin(Math.PI * pre) * (pre < 1 ? 1 : 0)), dir: G(frontDir.x, frontDir.y, 0).normalize() }, footR: { p: G(bp.x, bp.y, aH), dir: G(backDir.x, backDir.y, 0).normalize() },
    handL: wr(-0.02), handR: wr(0.1), elbow: 1,
  };
  return { spec, bat: hand, k: 1 };
}

/** A person who is not batting: where they stand and what they are ready to do */
export function roleOut(fig: Figure, kind: 'fielder' | 'keeper' | 'bowler', at: { x: number; y: number }, face: { x: number; y: number }, k = 1): Spec {
  const f = V(face.x, face.y, 0).normalize(), side = V(-f.y, f.x, 0), keeper = kind === 'keeper';
  const gap = (keeper ? 0.2 : 0.15) * k, aH = fig.ankleH, total = fig.legLen.thigh + fig.legLen.shin, off = Math.hypot(fig.hipOffset.l.x, fig.hipOffset.l.z);
  const bend = keeper ? 0.62 : 0.94, hz = Math.sqrt(Math.max(0.04, (bend * total) ** 2 - Math.max(0, gap - off) ** 2));
  const fp = (s: number) => G(at.x + side.x * gap * s + f.x * (keeper ? 0.0 : 0.04 * s), at.y + side.y * gap * s + f.y * (keeper ? 0.0 : 0.04 * s), aH);
  const dirOut = (s: number) => { const q = V(f.x + side.x * s * (keeper ? 0.35 : 0.12), f.y + side.y * s * (keeper ? 0.35 : 0.12), 0).normalize(); return G(q.x, q.y, 0).normalize(); };
  const pel = G(at.x - f.x * (keeper ? 0.12 : 0.0), at.y - f.y * (keeper ? 0.12 : 0.0), aH + hz - fig.hipOffset.l.y);
  const hz2 = keeper ? 0.3 : 0.74, fwd = keeper ? 0.42 : 0.3;
  const hand = (s: number) => G(at.x + f.x * fwd + side.x * 0.11 * s, at.y + f.y * fwd + side.y * 0.11 * s, hz2);
  return { pelvis: pel, pelvisFwd: G(f.x, f.y, 0), chestFwd: G(f.x, f.y, 0), lean: keeper ? 0.5 : 0.22, headDir: G(f.x, f.y, keeper ? 0.05 : -0.03), footL: { p: fp(1), dir: dirOut(1) }, footR: { p: fp(-1), dir: dirOut(-1) }, handL: hand(1), handR: hand(-1), elbow: 1 };
}

export type BodyPlan = {
  motion: BodyMotion; hand: 'RHB' | 'LHB'; align: Align; fix: FootFix; /** seconds between the fix's samples: one clip frame */ dt: number;
  /** a constant shift of the whole body (metres, scene x and z) that puts the bat where the ball met it, for a played shot */
  shift: { x: number; z: number };
  /** at the impact frame: how far the ball is from the bat (the segment from the grip to the toe), metres. Small for a shot, clear for a leave. */
  batGap: number | null;
};
/** The bat's full length from the top hand's grip to the toe, as the rig's bat is built */
const BODY_BAT = 0.86;
/** The sweet spot, from the grip */
const SWEET = 0.6;

const frameOf = (motion: BodyMotion, hand: 'RHB' | 'LHB', seconds: number) => { const f = bodyAt(motion, seconds); return hand === 'LHB' ? mirrorFrame(f) : f; };
/** The clip second the batter should be at the impact, and the one the stance is read from */
const impactSeconds = (m: BodyMotion) => (m.impactFrame ?? Math.round(m.transl.length * 0.6)) / m.fps;

/**
 * One ball's own motion, lined up with the pitch once: the first frame's hips line across the crease (right hip away from the bowler, as a right-hander
 * stands) and the pelvis over where the tracked stance ended at the impact frame. A left-hander's motion is mirrored into the right-hander's picture (the
 * scene mirrors it back). The feet are then walked through the whole clip once to find where each is planted, so playback can hold them still.
 * Throws when a frame is unusable, so the caller can show the held stance instead of a broken pose.
 */
export function planBody(fig: Figure, motion: BodyMotion, hand: 'RHB' | 'LHB', st: Stance, ball: { x: number; y: number; z: number } | null = null, meets = false): BodyPlan {
  const first = frameOf(motion, hand, 0), atImpact = frameOf(motion, hand, impactSeconds(motion));
  // the body is placed so that at the impact frame the pelvis is over where the stance ends (where the pad was when the ball met it); the stride before it comes from the clip's own root
  const mid = G(lerp(st.end.back.x, st.end.front.x, 0.68), lerp(st.end.back.y, st.end.front.y, 0.68), 0);
  const align = alignTo(first, { pelvis: { x: mid.x, z: mid.z }, hips: { x: 0, z: -1 } }, fig.height / SMPL_HEIGHT_M, atImpact);
  const T = motion.transl.length, feet: FootSamples = { L: [], R: [] };
  for (let i = 0; i < T; i++) {
    const p = place(frameOf(motion, hand, i / motion.fps), align);
    if (p.rot.some((q) => !Number.isFinite(q.x + q.y + q.z + q.w)) || !Number.isFinite(p.pelvis.x + p.pelvis.y + p.pelvis.z)) throw new Error(`body: bad frame ${i}`);
    fig.poseBody(p.rot, p.pelvis);
    feet.L.push(fig.joint('ankleL').clone()); feet.R.push(fig.joint('ankleR').clone());
  }
  const plan: BodyPlan = { motion, hand, align, fix: lockFeet(feet, 1 / motion.fps), dt: 1 / motion.fps, shift: { x: 0, z: 0 }, batGap: null };
  if (ball) {
    // the bat at the impact frame; for a played shot the body is shifted (level, never lifted) so the blade's sweet spot is where the ball arrived
    const at = impactSeconds(motion), grip = gripAndAlong(fig, plan, at);
    if (meets) {
      // the point of the blade (middle to toe) nearest the ball's height; the body is moved level so that point is where the ball is
      const bp = new THREE.Vector3(ball.x, ball.y, ball.z), tt = Math.min(0.95, Math.max(SWEET - 0.15, bp.clone().sub(grip.g).dot(grip.a) / BODY_BAT)), sweet = grip.g.clone().addScaledVector(grip.a, tt * BODY_BAT), s = { x: ball.x - sweet.x, z: ball.z - sweet.z }, d = Math.hypot(s.x, s.z), k = d > 0.7 ? 0.7 / d : 1;
      plan.shift = { x: s.x * k, z: s.z * k };
    }
    const g2 = gripAndAlong(fig, plan, at);
    plan.batGap = segDist(new THREE.Vector3(ball.x, ball.y, ball.z), g2.g, g2.g.clone().addScaledVector(g2.a, BODY_BAT));
  }
  return plan;
}

const segDist = (p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) => {
  const ab = b.clone().sub(a), t = Math.min(1, Math.max(0, p.clone().sub(a).dot(ab) / (ab.lengthSq() || 1)));
  return p.distanceTo(a.clone().addScaledVector(ab, t));
};

/** Pose the figure at a clip second and read where the bat's grip is and which way it points (the plan's own shift included) */
function gripAndAlong(fig: Figure, plan: BodyPlan, seconds: number) {
  const p = place(frameOf(plan.motion, plan.hand, seconds), plan.align), fx = fixAt(plan, seconds);
  p.pelvis.x += fx.x + plan.shift.x; p.pelvis.z += fx.z + plan.shift.z;
  fig.poseBody(p.rot, p.pelvis);
  reach(fig, p);
  return batAxis(fig, p.bat);
}

/** With key poses both hands are put on one grip, which is where the two wrists look to be, so they are on the handle and not a shoulder's width apart */
function reach(fig: Figure, p: { bat?: THREE.Vector3; grip?: THREE.Vector3 }) {
  if (!p.grip || !p.bat) return;
  const mid = fig.joint('shoulderL').clone().add(fig.joint('shoulderR')).multiplyScalar(0.5), g = mid.add(p.grip), a = p.bat.clone().normalize();
  fig.reachHands(g.clone().addScaledVector(a, 0.06), g.clone().addScaledVector(a, -0.06));
}

/** The bat's grip and direction: along the forearms when the motion has them, else along the line from the top hand to the bottom hand. The handle runs through both hands. */
function batAxis(fig: Figure, dir?: THREE.Vector3) {
  const top = fig.joint('wristL').clone(), bottom = fig.joint('wristR').clone(), d = bottom.clone().sub(top);
  const a = dir ? dir.clone().normalize() : d.length() > 0.08 ? d.clone().normalize() : top.clone().sub(fig.joint('shoulderL')).normalize();
  // the hands sit on the handle: the grip is a little above the hands' middle, along the handle
  const mid = top.clone().add(bottom).multiplyScalar(0.5);
  return { g: mid.addScaledVector(a, -0.11), a };
}

/** The pelvis shift at a clip second: the foot-lock fix, interpolated between frames */
const fixAt = (plan: BodyPlan, seconds: number) => {
  const n = plan.fix.x.length, f = Math.min(n - 1, Math.max(0, seconds / plan.dt)), i = Math.min(n - 2, Math.floor(f)), k = f - i;
  return n < 2 ? { x: plan.fix.x[0] ?? 0, z: plan.fix.z[0] ?? 0 } : { x: plan.fix.x[i] + (plan.fix.x[i + 1] - plan.fix.x[i]) * k, z: plan.fix.z[i] + (plan.fix.z[i + 1] - plan.fix.z[i]) * k };
};

/**
 * The batter at replay time `t` (negative while the lead-in plays the stance and trigger movement before the ball is released) from this ball's own frames.
 * Release and impact in the clip line up with the replay's, so at "Impact" the batter is in his real pose. Feet stay planted. The bat is held by both
 * hands: its handle runs through the two wrists for the whole swing.
 */
export function applyBodyBatter(fig: Figure, plan: BodyPlan, t: number, impactAt: number) {
  const sec = clipTime(plan.motion, t, impactAt), p = place(frameOf(plan.motion, plan.hand, sec), plan.align), fx = fixAt(plan, sec);
  p.pelvis.x += fx.x + plan.shift.x; p.pelvis.z += fx.z + plan.shift.z;
  if (p.rot.some((q) => !Number.isFinite(q.x + q.y + q.z + q.w)) || !Number.isFinite(p.pelvis.x + p.pelvis.y + p.pelvis.z)) throw new Error('body: bad frame');
  fig.poseBody(p.rot, p.pelvis);
  reach(fig, p);
  // no bat in GVHMR's body: the handle runs through both hands. With key poses the bat's angle comes from the forearms (the wrists and elbows); the blade is full size.
  const { g, a } = batAxis(fig, p.bat);
  fig.setBat(g, g.clone().addScaledVector(a, BODY_BAT), new THREE.Vector3(0, 0, 1));
}
