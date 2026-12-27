/**
 * The three phases shown on the lower-third: Stance, Bat-lift (the trigger, where the hands reach the top of the backlift) and
 * Contact. Everything is read from the landmarks already measured; no frame is invented. A phase that cannot be read is left out,
 * never guessed.
 */
import type { Landmark } from '@/lib/analysis/pose-metrics';

export type PhaseKey = 'stance' | 'lift' | 'contact';
export type PhaseTime = { key: PhaseKey; label: string; time: number };

const WRISTS = [15, 16];
const SEEN = 0.5;

function handsY(lm: Landmark[] | undefined): number | null {
  if (!lm) return null;
  const ys = WRISTS.map((i) => lm[i]).filter((p): p is Landmark => !!p && (p.visibility ?? 1) >= SEEN).map((p) => p.y);
  return ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : null;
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

/** Draws small stills from a clip at the given times. Resolves with whichever frames could be drawn. */
export async function captureStills(src: string, phases: PhaseTime[], width = 160): Promise<Array<{ key: PhaseKey; label: string; src: string }>> {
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
    out.push({ key: phase.key, label: phase.label, src: canvas.toDataURL('image/jpeg', 0.7) });
  }
  video.removeAttribute('src');
  video.load();
  return out;
}
