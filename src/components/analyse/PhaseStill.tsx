'use client';

// The measured moment as a real frame, with the same pose overlay as the main player.
// A missing still is a plain empty state. This panel never draws a stick figure.

import { useLayoutEffect, useRef } from 'react';
import type { Hand, Landmark, MetricResult, Mode, ShotType, View } from '@/lib/analysis/pose-metrics';
import { paintOverlay, pickHighlights } from '@/lib/analysis/pose-overlay';

export function PhaseStill({
  src, pose, metrics, mode = 'batting', hand = 'right', view = 'side', shot, overlay = false, label,
}: {
  src: string | null;
  pose?: Landmark[];
  metrics?: MetricResult[];
  mode?: Mode;
  hand?: Hand;
  view?: View;
  shot?: ShotType;
  /** Paint the pose overlay on a raw frame. Leave off when the still already carries the overlay. */
  overlay?: boolean;
  label?: string;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!overlay || !src || !pose || !img || !canvas) return;
    const draw = () => {
      const w = img.clientWidth;
      const h = img.clientHeight;
      if (w < 2 || h < 2) return;
      const ratio = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const points = pose.map((point) => ({ x: point.x * w, y: point.y * h, visibility: point.visibility }));
      paintOverlay(ctx, points, {
        mode,
        hand,
        highlights: metrics ? pickHighlights(metrics, mode, hand, view, shot) : [],
        scale: ratio,
        headCap: 22 * ratio,
        bat: true,
      });
    };
    if (img.complete) draw();
    else img.addEventListener('load', draw);
    const resize = new ResizeObserver(draw);
    resize.observe(img);
    return () => {
      img.removeEventListener('load', draw);
      resize.disconnect();
    };
  }, [src, pose, metrics, mode, hand, view, shot, overlay]);

  if (!src) {
    return (
      <div className="v8-still-empty" role="status">
        <p>No still is available for this contact. The measurements still stand.</p>
      </div>
    );
  }

  return (
    <figure className="v8-still" aria-label={label ?? 'Contact frame with the measured pose overlay'}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={imgRef} src={src} alt="" />
      {overlay ? <canvas ref={canvasRef} aria-hidden className="v8-still-overlay" /> : null}
    </figure>
  );
}
