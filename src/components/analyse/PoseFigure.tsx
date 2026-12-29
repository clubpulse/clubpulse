'use client';

import { useLayoutEffect, useRef } from 'react';
import { MIN_VISIBILITY, type Hand, type Landmark, type MetricResult, type Mode, type ShotType, type View } from '@/lib/analysis/pose-metrics';
import { paintOverlay, pickHighlights } from '@/lib/analysis/pose-overlay';

const SIZE = 340;

/**
 * The biomechanics figure: the player's body position at one moment, drawn large on its own,
 * with the measured joint angles marked and coloured by how they scored. It is cropped to the
 * player, so it stays readable even when they are small in the video.
 */
export function PoseFigure({ pose, width, height, metrics, mode, hand, view = 'side', shot, mirrored, labels = 'measured', bat, size = SIZE, label }: {
  pose: Landmark[]; width: number; height: number; metrics: MetricResult[]; mode: Mode; hand: Hand; view?: View; shot?: ShotType; mirrored?: boolean;
  /** 'measured' writes the angle in this position; 'target' writes the range to aim for (for the textbook figure) */
  labels?: 'measured' | 'target';
  /** Bat to draw, from the hands to the toe, in the same 0 to 1 units as the pose */
  bat?: [number, number, number, number] | null;
  size?: number;
  label?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const seenNow = (i: number) => (pose[i]?.visibility ?? 0) >= MIN_VISIBILITY;
  const canDraw = pose.filter((point, i) => (i === 0 || i >= 11) && (point?.visibility ?? 0) >= MIN_VISIBILITY).length >= 4;
  const bones: Array<[number, number]> = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
  const rawSvg = (i: number) => ({ x: (mirrored ? 1 - pose[i].x : pose[i].x) * 100, y: pose[i].y * 100 });
  const bodyIdx = pose.map((_, i) => i).filter((i) => (i === 0 || i >= 11) && seenNow(i));
  const xs = bodyIdx.map((i) => rawSvg(i).x);
  const ys = bodyIdx.map((i) => rawSvg(i).y);
  const minX = Math.min(...xs); const maxX = Math.max(...xs);
  const minY = Math.min(...ys); const maxY = Math.max(...ys);
  const box = Math.max(1, maxX - minX, maxY - minY);
  const pad = 12;
  const svgPoint = (i: number) => {
    const p = rawSvg(i);
    return {
      x: pad + ((p.x - minX) / box) * (100 - pad * 2) + ((box - (maxX - minX)) / box) * (100 - pad * 2) / 2,
      y: pad + ((p.y - minY) / box) * (100 - pad * 2) + ((box - (maxY - minY)) / box) * (100 - pad * 2) / 2,
    };
  };

  useLayoutEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const ratio = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = size * ratio;
    canvas.height = size * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const seen = (i: number) => (pose[i]?.visibility ?? 0) >= MIN_VISIBILITY;
    // Work in video pixels so angles are true, then fit the player's bounding box to the canvas
    const raw = (i: number) => ({ x: (mirrored ? 1 - pose[i].x : pose[i].x) * width, y: pose[i].y * height });
    const body = pose.map((_, i) => i).filter((i) => (i === 0 || i >= 11) && seen(i));
    if (body.length < 4) return;
    const xs = body.map((i) => raw(i).x);
    const ys = body.map((i) => raw(i).y);
    // Keep the whole bat in the picture too
    if (bat) {
      xs.push((mirrored ? 1 - bat[0] : bat[0]) * width, (mirrored ? 1 - bat[2] : bat[2]) * width);
      ys.push(bat[1] * height, bat[3] * height);
    }
    const boxW = Math.max(1, Math.max(...xs) - Math.min(...xs));
    const boxH = Math.max(1, Math.max(...ys) - Math.min(...ys));
    const pad = size * 0.14;
    const scale = Math.min((size - pad * 2) / boxW, (size - pad * 2) / boxH);
    const offsetX = (size - boxW * scale) / 2 - Math.min(...xs) * scale;
    const offsetY = (size - boxH * scale) / 2 - Math.min(...ys) * scale;
    const at = (i: number) => ({ x: raw(i).x * scale + offsetX, y: raw(i).y * scale + offsetY });

    // Ground line under the lower foot
    const ground = Math.max(...body.map((i) => at(i).y)) + 6;
    ctx.strokeStyle = 'rgba(245,244,239,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(16, ground);
    ctx.lineTo(size - 16, ground);
    ctx.stroke();

    // Bat, behind the body
    if (bat) {
      const flip = (x: number) => (mirrored ? 1 - x : x) * width;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#C8A46B';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(flip(bat[0]) * scale + offsetX, bat[1] * height * scale + offsetY);
      ctx.lineTo(flip(bat[2]) * scale + offsetX, bat[3] * height * scale + offsetY);
      ctx.stroke();
    }

    const pixels = pose.map((point, index) => {
      const placed = at(index);
      return { x: placed.x, y: placed.y, visibility: point?.visibility ?? 0 };
    });
    // A readable skeleton first, so the panel is never a blank box if the overlay cannot mark angles.
    const bones: Array<[number, number]> = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
    ctx.strokeStyle = 'rgba(245,244,239,0.88)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const [a, b] of bones) {
      if (!seen(a) || !seen(b)) continue;
      const p = at(a); const q = at(b);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
    }
    paintOverlay(ctx, pixels, {
      mode,
      hand,
      highlights: pickHighlights(metrics, mode, hand, view, shot, labels === 'target'),
      scale: 1,
      headCap: 22 * (size / 720),
    });
  }, [pose, width, height, metrics, mode, hand, view, shot, mirrored, labels, bat, size]);

  if (!canDraw) {
    return (
      <div className="v8-pose-fallback" role="img" aria-label="No figure could be drawn from this clip">
        <svg viewBox="0 0 120 160" width="120" height="160" aria-hidden>
          <circle cx="60" cy="22" r="12" fill="none" stroke="#F5F4EF" strokeWidth="3" />
          <path d="M60 34v42M60 48L38 70M60 48l22 22M60 76L44 118M60 76l16 42" fill="none" stroke="#F5F4EF" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <p>This clip did not give enough body points to draw a figure. The measurements still stand.</p>
      </div>
    );
  }

  return (
    <div className="v8-pose" role="img" aria-label={label ?? 'Diagram of your body position with the measured joint angles marked'}>
      <svg viewBox="0 0 100 100" className="v8-pose-svg" aria-hidden>
        {bones.map(([a, b]) => seenNow(a) && seenNow(b) ? <line key={`${a}-${b}`} x1={svgPoint(a).x} y1={svgPoint(a).y} x2={svgPoint(b).x} y2={svgPoint(b).y} /> : null)}
        {pose.map((point, i) => (i === 0 || i >= 11) && seenNow(i) ? <circle key={i} cx={svgPoint(i).x} cy={svgPoint(i).y} r="1.4" /> : null)}
      </svg>
      <canvas ref={ref} aria-hidden className="v8-pose-canvas" style={{ width: size, maxWidth: '100%', aspectRatio: '1' }} />
    </div>
  );
}
