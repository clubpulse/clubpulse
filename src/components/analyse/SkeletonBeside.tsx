'use client';
// The clean clip and, beside it, the skeleton on its own panel. The skeleton is never drawn on top of the video.
// The panel follows the video's own clock, so scrubbing or playing keeps the two together.
import { useEffect, useRef } from 'react';
import { fitToPanel, paintOverlay, paintTimeBadge, stableFit, smoothOverlayFrame } from '@/lib/analysis/pose-overlay';
import type { Landmark } from '@/lib/analysis/pose-metrics';

export function SkeletonBeside({ src, frames, times, width, height }: { src: string; frames: Landmark[][]; times: number[]; width: number; height: number }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // A compact panel: portrait clips get 4:5 so there is no tall empty void under the batter
  const aspect = width / height < 1 ? '4 / 5' : `${width} / ${height}`;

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
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, alignItems: 'stretch' }} data-skeleton-beside>
      <video ref={videoRef} src={src} controls playsInline muted loop style={{ width: '100%', height: '100%', aspectRatio: aspect, maxHeight: '55vh', objectFit: 'contain', borderRadius: 12, background: '#000' }} aria-label="Your clip" />
      <canvas ref={canvasRef} role="img" aria-label="Your body as a skeleton, beside the clip" style={{ width: '100%', aspectRatio: aspect, height: '100%', maxHeight: '55vh', borderRadius: 12, background: '#0A1024', border: '1px solid rgba(255,255,255,0.12)' }} />
    </div>
  );
}
