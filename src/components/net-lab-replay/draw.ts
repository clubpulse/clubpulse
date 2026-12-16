// Canvas drawing for the replay overlays. Pure drawing: every position comes from src/lib/net-lab/replay, nothing is decided here.
import { OVERLAY_BONES, OVERLAY_JOINTS } from '@/lib/analysis/pose-overlay';
import { jointOk, type Marker } from '@/lib/net-lab/replay/confidence';
import { toCanvas, smoothPath, type PathRun, type Rect } from '@/lib/net-lab/replay/geometry';
import type { BatLine, TrailPiece } from '@/lib/net-lab/replay/bat';
import type { Pt } from '@/lib/net-lab/replay/types';

export const LIME = '#C6FF1A';
export const CREAM = '#F0E2BE';
export const PINK = '#F8509A';
const MARK: Record<Marker['kind'], string> = { release: CREAM, bounce: PINK, impact: '#FFFFFF' };

function trace(ctx: CanvasRenderingContext2D, pts: Pt[], r: Rect) {
  ctx.beginPath();
  pts.forEach((p, i) => { const c = toCanvas(p, r); if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y); });
}

/** Solid where the tracker was sure, dotted where it was not. A dotted run is never drawn with a solid stroke. */
export function drawBallRuns(ctx: CanvasRenderingContext2D, runs: PathRun[], r: Rect, unit: number) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const run of runs) {
    if (run.points.length < 2) continue;
    ctx.strokeStyle = run.style === 'solid' ? LIME : 'rgba(240,226,190,0.85)';
    ctx.lineWidth = (run.style === 'solid' ? 3 : 2.2) * unit;
    ctx.setLineDash(run.style === 'solid' ? [] : [2 * unit, 6 * unit]);
    trace(ctx, run.points, r); ctx.stroke();
  }
  ctx.setLineDash([]);
}

export function drawMarkers(ctx: CanvasRenderingContext2D, markers: Marker[], t: number, r: Rect, unit: number) {
  for (const m of markers) {
    if (m.t > t) continue; // a marker appears when the clip reaches it
    const c = toCanvas(m, r);
    ctx.lineWidth = 2.5 * unit; ctx.strokeStyle = MARK[m.kind];
    ctx.beginPath(); ctx.arc(c.x, c.y, 7 * unit, 0, Math.PI * 2);
    if (m.sure) { ctx.fillStyle = MARK[m.kind]; ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1; } else { ctx.setLineDash([2 * unit, 3 * unit]); }
    ctx.stroke(); ctx.setLineDash([]);
  }
}

export function drawBallHead(ctx: CanvasRenderingContext2D, p: Pt | null, sure: boolean, r: Rect, unit: number) {
  if (!p) return;
  const c = toCanvas(p, r);
  ctx.beginPath(); ctx.arc(c.x, c.y, 5 * unit, 0, Math.PI * 2);
  ctx.fillStyle = sure ? LIME : CREAM; ctx.fill();
  ctx.lineWidth = 2 * unit; ctx.strokeStyle = '#0A1024'; ctx.stroke();
}

/** The swing as a fading trail of the bat tip, then the bat itself as a line from the hands. The face end is a ring, only when it is sure. */
export function drawBat(ctx: CanvasRenderingContext2D, trail: TrailPiece[], line: BatLine | null, r: Rect, unit: number) {
  ctx.lineCap = 'round';
  for (const p of trail) {
    const a = toCanvas(p.from, r), b = toCanvas(p.to, r);
    ctx.strokeStyle = `rgba(240,226,190,${(0.15 + 0.8 * p.alpha).toFixed(3)})`;
    ctx.lineWidth = (2 + 5 * p.alpha) * unit;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  if (!line) return;
  const h = toCanvas(line.hands, r), t = toCanvas(line.tip, r);
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 4 * unit;
  ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(t.x, t.y); ctx.stroke();
  if (line.faceEnd) { ctx.strokeStyle = LIME; ctx.lineWidth = 2.5 * unit; ctx.beginPath(); ctx.arc(t.x, t.y, 6 * unit, 0, Math.PI * 2); ctx.stroke(); }
}

/** The skeleton. A bone is drawn only when both of its joints are sure, so a hidden limb simply is not there. */
export function drawBody(ctx: CanvasRenderingContext2D, lm: Array<{ x: number; y: number; visibility?: number }>, r: Rect, unit: number) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(244,242,236,0.9)'; ctx.lineWidth = 3 * unit;
  for (const [a, b] of OVERLAY_BONES) {
    if (!jointOk(lm, a, b)) continue;
    const p = toCanvas(lm[a], r), q = toCanvas(lm[b], r);
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
  }
  ctx.fillStyle = LIME;
  for (const i of OVERLAY_JOINTS) {
    if (!jointOk(lm, i)) continue;
    const c = toCanvas(lm[i], r);
    ctx.beginPath(); ctx.arc(c.x, c.y, 3.5 * unit, 0, Math.PI * 2); ctx.fill();
  }
}

export { smoothPath };
