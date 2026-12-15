'use client';

// Live: the camera full screen with a slim scoreboard on top and a "Ball detected" pulse. Everything else waits until the ball is read.
import { useEffect, useRef } from 'react';
import { ballLabel, type PlayedBall, type SessionStats } from '@/lib/net-lab/contest/session';
import { NetView } from './NetView';

/** The slim scoreboard: runs and wickets, the ball in the over, and the last balls. */
export function ScoreStrip({ stats, balls, total }: { stats: SessionStats; balls: PlayedBall[]; total: number }) {
  const last = balls.slice(-6);
  const inOver = (stats.legalBalls % 6) + 1;
  return (
    <div className="flex items-center justify-between gap-3 rounded-full bg-[#0A1024]/85 px-4 py-2 text-sm backdrop-blur" aria-label="Scoreboard">
      <b className="text-lg" style={{ fontFamily: 'var(--font-syne, inherit)' }}>{stats.runs}/{stats.wickets}</b>
      <span className="text-[#8A93B2]">BALL {inOver} OF {Math.min(6, total)} THIS OVER</span>
      <span className="flex gap-1">{last.map((b) => <i key={b.index} className="rounded-full bg-[#121A36] px-2 py-0.5 text-xs font-bold not-italic">{ballLabel(b.call)}</i>)}</span>
    </div>
  );
}

export function LiveScreen({ stats, balls, total, detected, useCamera = true, children }: { stats: SessionStats; balls: PlayedBall[]; total: number; detected: boolean; useCamera?: boolean; children?: React.ReactNode }) {
  const video = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    let stream: MediaStream | null = null, dead = false;
    if (!useCamera || !navigator.mediaDevices?.getUserMedia) return;
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then((s) => { if (dead) { s.getTracks().forEach((t) => t.stop()); return; } stream = s; if (video.current) video.current.srcObject = s; }).catch(() => undefined);
    return () => { dead = true; stream?.getTracks().forEach((t) => t.stop()); };
  }, [useCamera]);
  return (
    <div className="relative h-[68dvh] overflow-hidden rounded-3xl bg-[#0F1730] ring-1 ring-white/10 lg:h-[560px]">
      <div className="absolute inset-0">{useCamera ? <video ref={video} autoPlay playsInline muted className="h-full w-full object-cover" aria-label="Camera" /> : null}<div className="absolute inset-0 opacity-90 [&>svg]:h-full"><NetView height={560} /></div></div>
      <div className="absolute inset-x-3 top-3"><ScoreStrip stats={stats} balls={balls} total={total} /></div>
      {detected && <div className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-[#C6FF1A] px-4 py-2 text-sm font-bold text-[#0A1024] nlc-pop" role="status">Ball detected</div>}
      {children && <div className="absolute inset-x-3 bottom-3">{children}</div>}
    </div>
  );
}
