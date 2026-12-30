/**
 * Phase stills for batting and bowling. Frames come only from landmarks and contact results already measured.
 * A phase that cannot be read is left out, never guessed.
 */
import type { Hand, Landmark, MetricResult, Mode, ShotType, View } from '@/lib/analysis/pose-metrics';
import { findReleaseFrame } from '@/lib/analysis/pose-metrics';
import { paintOverlay } from '@/lib/analysis/pose-overlay';

export type PhaseKey =
  | 'stance' | 'lift' | 'contact'
  | 'runup' | 'backfoot' | 'frontfoot' | 'release' | 'follow';

export type PhaseTime = { key: PhaseKey; label: string; time: number };

const WRISTS = [15, 16];
const ANKLES = [27, 28];
const SEEN = 0.5;

function handsY(lm: Landmark[] | undefined): number | null {
  if (!lm) return null;
  const ys = WRISTS.map((i) => lm[i]).filter((p): p is Landmark => !!p && (p.visibility ?? 1) >= SEEN).map((p) => p.y);
  return ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : null;
}

function ankleY(lm: Landmark[] | undefined, index: number): number | null {
  const p = lm?.[index];
  return p && (p.visibility ?? 1) >= SEEN ? p.y : null;
}

/** Stance is the first frame the hands are read, the lift is the highest the hands get before contact, contact is the measured frame. */
export function phaseTimes(frames: Landmark[][], times: number[], contactIndex: number, contactTime?: number): PhaseTime[] {
  if (!frames.length || frames.length !== times.length || contactIndex < 1 || contactIndex >= frames.length) return [];
  let stance = -1;
  for (let i = 0; i < contactIndex; i++) { if (handsY(frames[i]) !== null) { stance = i; break; } }
  let lift = -1;
  for (let i = Math.max(stance, 0); i < contactIndex; i++) {
    const y = handsY(frames[i]);
    if (y === null) continue;
    if (lift < 0 || y < (handsY(frames[lift]) as number)) lift = i;
  }
  const out: PhaseTime[] = [];
  if (stance >= 0) out.push({ key: 'stance', label: 'Stance', time: times[stance] as number });
  if (lift > stance && stance >= 0) out.push({ key: 'lift', label: 'Bat-lift', time: times[lift] as number });
  out.push({ key: 'contact', label: 'Contact', time: contactTime ?? (times[contactIndex] as number) });
  return out;
}

function lowestAnkleBefore(frames: Landmark[][], ankle: number, from: number, to: number): number {
  let best = -1;
  let bestY = -1;
  for (let i = Math.max(0, from); i <= Math.min(frames.length - 1, to); i++) {
    const y = ankleY(frames[i], ankle);
    if (y === null) continue;
    if (y > bestY) { bestY = y; best = i; }
  }
  return best;
}

/** Bowling phases from the same release and foot readings the analysis already uses. Missing events are left out. */
export function bowlingPhaseTimes(frames: Landmark[][], times: number[], hand: Hand, width: number, height: number): PhaseTime[] {
  if (!frames.length || frames.length !== times.length) return [];
  const release = findReleaseFrame(frames, hand, width, height, times);
  if (release == null || release < 1) return [];
  const frontAnkle = hand === 'right' ? 27 : 28;
  const backAnkle = hand === 'right' ? 28 : 27;
  const front = lowestAnkleBefore(frames, frontAnkle, Math.max(0, release - 18), release);
  const back = front > 0 ? lowestAnkleBefore(frames, backAnkle, Math.max(0, front - 16), front - 1) : -1;
  let runup = -1;
  for (let i = 0; i < (back > 0 ? back : release); i++) {
    if (ANKLES.some((a) => ankleY(frames[i], a) !== null)) { runup = i; break; }
  }
  const follow = Math.min(frames.length - 1, release + 6);
  const out: PhaseTime[] = [];
  if (runup >= 0) out.push({ key: 'runup', label: 'Run-up', time: times[runup] as number });
  if (back >= 0) out.push({ key: 'backfoot', label: 'Back-foot contact', time: times[back] as number });
  if (front >= 0 && front !== back) out.push({ key: 'frontfoot', label: 'Front-foot landing', time: times[front] as number });
  out.push({ key: 'release', label: 'Release', time: times[release] as number });
  if (follow > release) out.push({ key: 'follow', label: 'Follow-through', time: times[follow] as number });
  return out;
}

export function nearestFrame(times: number[], time: number): number {
  let best = 0;
  for (let i = 1; i < times.length; i++) if (Math.abs(times[i] - time) < Math.abs(times[best] - time)) best = i;
  return best;
}

export type StillCapture = {
  frames?: Landmark[][];
  times?: number[];
  mode?: Mode;
  hand?: Hand;
  view?: View;
  shot?: ShotType;
  metrics?: MetricResult[];
  highlight?: number | null;
};

/** Draws stills from a clip at the given times, with the pose overlay when landmarks are supplied. */
export async function captureStills(src: string, phases: PhaseTime[], width = 160, extra: StillCapture = {}): Promise<Array<{ key: PhaseKey; label: string; src: string }>> {
  if (typeof document === 'undefined' || !src) return [];
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = src;
  await new Promise<void>((resolve) => {
    video.onloadeddata = () => resolve();
    video.onerror = () => resolve();
  });
  const out: Array<{ key: PhaseKey; label: string; src: string }> = [];
  if (!video.videoWidth) return out;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.round((width * video.videoHeight) / video.videoWidth);
  const ctx = canvas.getContext('2d');
  if (!ctx) return out;
  for (const phase of phases) {
    const done = await new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => resolve(false), 2500);
      video.onseeked = () => { clearTimeout(timer); resolve(true); };
      video.currentTime = phase.time;
    });
    if (!done) continue;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    if (extra.frames && extra.times && extra.mode && extra.hand) {
      const idx = nearestFrame(extra.times, phase.time);
      const pose = extra.frames[idx];
      if (pose) {
        const points = pose.map((p) => ({ x: p.x * canvas.width, y: p.y * canvas.height, visibility: p.visibility }));
        paintOverlay(ctx, points, { mode: extra.mode, hand: extra.hand, scale: Math.max(1, canvas.width / 480) });
        if (extra.highlight != null && points[extra.highlight] && (points[extra.highlight].visibility ?? 1) >= SEEN) {
          const j = points[extra.highlight];
          ctx.beginPath();
          ctx.arc(j.x, j.y, Math.max(10, canvas.width * 0.035), 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(198,255,26,0.85)';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }
    }
    out.push({ key: phase.key, label: phase.label, src: canvas.toDataURL('image/jpeg', 0.72) });
  }
  video.removeAttribute('src');
  video.load();
  return out;
}

export function highlightJoint(metricKey: string | null | undefined, hand: Hand = 'right'): number | null {
  if (!metricKey) return null;
  if (/head|eye/i.test(metricKey)) return 0;
  if (/frontKnee|knee/i.test(metricKey)) return hand === 'right' ? 25 : 26;
  if (/shoulder/i.test(metricKey)) return hand === 'right' ? 11 : 12;
  if (/elbow|arm/i.test(metricKey)) return hand === 'right' ? 14 : 13;
  if (/foot|ankle/i.test(metricKey)) return hand === 'right' ? 27 : 28;
  return 0;
}
