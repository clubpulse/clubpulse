'use client';

// The small pitch panel beside the clip: the ball's path from above and from the side, in step with the clip time. No figure of a person.
// Two orthographic views on a canvas, not a WebGL scene, so the clip and the panel both hold 60 fps on a mid-range phone.
// With the tracker's own metre path the line is solid. With only an estimate from the video it is dotted and says so.
// `billboards` is the phase 2 seam: the real batter, cut out of the clip, stood on the pitch. Nothing passes any yet.
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { PITCH_LENGTH_M, pitchAt, type PitchPath } from '@/lib/net-lab/replay/pitch';
import type { PitchBillboard } from '@/lib/net-lab/replay/cutout';
import { CREAM, LIME } from './draw';

export type PitchPanelHandle = { draw: (t: number) => void };

const HALF_W = 1.6;     // metres either side of the middle stump drawn in the top view
const TOP_H = 2.6;      // metres of height drawn in the side view

export const PitchPanel = forwardRef<PitchPanelHandle, { path: PitchPath | null; billboards?: PitchBillboard[] }>(function PitchPanel({ path, billboards }, ref) {
  const top = useRef<HTMLCanvasElement>(null);
  const side = useRef<HTMLCanvasElement>(null);
  void billboards;
  const lastT = useRef(0);

  const stat = useMemo(() => {
    if (!path) return null;
    const s = path.samples;
    const bounce = s.reduce((lowest, p) => (p.y < lowest.y ? p : lowest), s[0]);
    return { bounceZ: bounce.z };
  }, [path]);

  const paint = useCallback((t: number) => {
    lastT.current = t;
    const sizes: Array<[HTMLCanvasElement | null, 'top' | 'side']> = [[top.current, 'top'], [side.current, 'side']];
    for (const [cv, kind] of sizes) {
      if (!cv) continue;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      const ctx = cv.getContext('2d');
      if (!ctx) continue;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const pad = 8;
      // top view: pitch runs up the canvas (bowler at the top); side view: pitch runs left to right
      const mapTop = (x: number, z: number) => ({ x: pad + ((x + HALF_W) / (2 * HALF_W)) * (w - 2 * pad), y: pad + (z / PITCH_LENGTH_M) * (h - 2 * pad) });
      const mapSide = (z: number, y: number) => ({ x: pad + (z / PITCH_LENGTH_M) * (w - 2 * pad), y: h - pad - (Math.min(y, TOP_H) / TOP_H) * (h - 2 * pad) });
      const m = (p: { x: number; y: number; z: number }) => (kind === 'top' ? mapTop(p.x, p.z) : mapSide(p.z, p.y));
      // the pitch itself
      ctx.strokeStyle = 'rgba(231,235,248,0.28)'; ctx.fillStyle = 'rgba(231,235,248,0.06)'; ctx.lineWidth = 1;
      if (kind === 'top') {
        const a = mapTop(-1.52, 0), b = mapTop(1.52, PITCH_LENGTH_M);
        ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y); ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
        for (const z of [1.22, PITCH_LENGTH_M - 1.22]) { const l = mapTop(-1.52, z), r = mapTop(1.52, z); ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(r.x, r.y); ctx.stroke(); }
      } else {
        const l = mapSide(0, 0), r = mapSide(PITCH_LENGTH_M, 0);
        ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(r.x, r.y); ctx.stroke();
        for (const z of [0, PITCH_LENGTH_M]) { const a = mapSide(z, 0), b = mapSide(z, 0.71); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      if (!path) continue;
      // the path, whole, then the part passed in bright
      const pts = path.samples.map(m);
      ctx.setLineDash(path.estimated ? [3, 5] : []);
      ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(240,226,190,0.35)'; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
      ctx.strokeStyle = path.estimated ? CREAM : LIME; ctx.lineWidth = 3;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < path.samples.length; i++) { if (path.samples[i].t > t) break; if (!started) { ctx.moveTo(pts[i].x, pts[i].y); started = true; } else ctx.lineTo(pts[i].x, pts[i].y); }
      const now = pitchAt(path, t);
      if (now && started) { const q = m(now); ctx.lineTo(q.x, q.y); }
      ctx.stroke(); ctx.setLineDash([]);
      if (now) { const q = m(now); ctx.beginPath(); ctx.arc(q.x, q.y, 4.5, 0, Math.PI * 2); ctx.fillStyle = path.estimated ? CREAM : LIME; ctx.fill(); ctx.strokeStyle = '#0A1024'; ctx.lineWidth = 1.5; ctx.stroke(); }
    }
  }, [path]);

  useImperativeHandle(ref, () => ({ draw: paint }), [paint]);
  useEffect(() => { paint(lastT.current); }, [paint]);
  useEffect(() => { const on = () => paint(lastT.current); window.addEventListener('resize', on); return () => window.removeEventListener('resize', on); }, [paint]);

  return (
    <section aria-label="The ball on the pitch" className="rounded-2xl bg-[#121A36] p-3">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8A93B2]">On the pitch</h3>
        {path?.estimated && <span className="rounded-full bg-[#0F1730] px-2 py-0.5 text-[11px] font-semibold text-[#F0E2BE]">Estimate from the video</span>}
      </div>
      {path ? (
        <div className="grid grid-cols-[88px_1fr] gap-2">
          <canvas ref={top} aria-label="Top view of the ball path" className="h-40 w-full" />
          <canvas ref={side} aria-label="Side view of the ball path" className="h-40 w-full" />
        </div>
      ) : (
        <p className="py-6 text-center text-sm text-[#8A93B2]">No ball path in this clip.</p>
      )}
      {path && stat && <p className="mt-2 text-xs text-[#8A93B2]">Pitched about {Math.round(stat.bounceZ)} m from the bowler{path.estimated ? ', roughly' : ''}.</p>}
    </section>
  );
});
