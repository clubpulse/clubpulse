'use client';
// The clean clip and, beside it, the skeleton on its own panel. The skeleton is never drawn on top of the video.
// The panel follows the video's own clock, so scrubbing or playing keeps the two together.
import { useEffect, useRef } from 'react';
import { drawBody } from '@/components/net-lab-replay/draw';
import { containRect, poseAt } from '@/lib/net-lab/replay/geometry';
import type { Landmark } from '@/lib/analysis/pose-metrics';

export function SkeletonBeside({ src, frames, times, width, height }: { src: string; frames: Landmark[][]; times: number[]; width: number; height: number }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const video = videoRef.current, canvas = canvasRef.current;
    if (!video || !canvas) return;
    const poses = frames.map((lm, i) => ({ t: times[i], lm }));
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
          const rect = containRect(width, height, cw, ch);
          const lm = poseAt(poses, video.currentTime, 0.15);
          if (lm) drawBody(ctx, lm, rect, Math.max(0.8, rect.h / 540));
        }
      }
      raf = requestAnimationFrame(paint);
    };
    raf = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(raf);
  }, [frames, times, width, height]);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }} data-skeleton-beside>
      <video ref={videoRef} src={src} controls playsInline muted loop style={{ width: '100%', borderRadius: 12, background: '#0A1024' }} aria-label="Your clip" />
      <canvas ref={canvasRef} role="img" aria-label="Your body as a skeleton, beside the clip" style={{ width: '100%', aspectRatio: `${width} / ${height}`, borderRadius: 12, background: '#0A1024' }} />
    </div>
  );
}
