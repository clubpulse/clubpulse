'use client';
// The clean clip and, beside it, the skeleton on its own panel. The skeleton is never drawn on top of the video.
// The panel follows the video's own clock, so scrubbing or playing keeps the two together.
import { useEffect, useRef } from 'react';
import { fitToPanel, paintOverlay, paintTimeBadge, stableFit, smoothOverlayFrame } from '@/lib/analysis/pose-overlay';
import type { Landmark } from '@/lib/analysis/pose-metrics';

export function SkeletonBeside({ src, frames, times, width, height }: { src: string; frames: Landmark[][]; times: number[]; width: number; height: number }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // The clip's real shape for both panels, so neither is letterboxed or stretched
  const aspect = `${width} / ${height}`;
  const portrait = width < height;

  useEffect(() => {
    const video = videoRef.current, canvas = canvasRef.current;
    if (!video || !canvas) return;
    let raf = 0;
    let lastT = -1;
    const paint = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = Math.round(canvas.clientWidth * dpr), ch = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; lastT = -1; }
      if (video.currentTime !== lastT) {
        lastT = video.currentTime;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, cw, ch);
          // The nearest stored frame, bridged over short dropouts and placed with the clip's one stable scale
          let near = 0;
          while (near < times.length - 1 && times[near + 1] <= video.currentTime) near++;
          const lm = Math.abs((times[near] ?? Infinity) - video.currentTime) < 0.15 ? smoothOverlayFrame(frames, near, times) : null;
          if (lm && cw > 0 && ch > 0) {
            const pixels = lm.map((p) => ({ x: p.x * cw, y: p.y * ch, visibility: p.visibility }));
            paintOverlay(ctx, fitToPanel(pixels, cw, ch, stableFit(frames, cw, ch)), { mode: 'batting', hand: 'right', scale: dpr, headCap: 22 * dpr, panel: true });
          }
          paintTimeBadge(ctx, video.currentTime, dpr);
        }
      }
      raf = requestAnimationFrame(paint);
    };
    raf = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(raf);
  }, [frames, times]);

  return (
    <div className={`beside ${portrait ? 'beside-portrait' : 'beside-landscape'}`} data-skeleton-beside>
      <style>{`
        .beside { display: grid; gap: 8px; align-items: stretch; }
        .beside-portrait { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .beside-landscape { grid-template-columns: minmax(0, 1fr); }
        .beside > * { width: 100%; height: 100%; border-radius: 12px; }
        .beside-portrait > * { max-height: 55vh; }
        .beside-landscape > * { max-height: 30vh; }
        @media (min-width: 640px) {
          .beside { gap: 12px; }
          .beside-landscape { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .beside > * { max-height: 70vh; }
        }
      `}</style>
      <video ref={videoRef} src={src} controls playsInline muted loop style={{ aspectRatio: aspect, objectFit: 'contain', background: '#000' }} aria-label="Your clip" />
      <canvas ref={canvasRef} role="img" aria-label="Your body as a skeleton, beside the clip" style={{ aspectRatio: aspect, background: '#0A1024', border: '1px solid rgba(255,255,255,0.12)' }} />
    </div>
  );
}
