'use client';

// The result of a Film session: the best five, the five to work on, and every ball. Tapping a ball opens it in the
// normal analysis (2D and 3D). "Play" steps through a set as a reel, one ball after another.

import { useEffect, useState } from 'react';
import { pickBestWorst, type FilmBall } from '@/lib/analysis/film-session';

export type FilmBallRow = FilmBall & { label: string };

const REEL_MS = 3500;

function Row({ ball, on, onPick }: { ball: FilmBallRow; on: boolean; onPick: (n: number) => void }) {
  return (
    <li>
      <button type="button" aria-pressed={on} onClick={() => onPick(ball.number)}
        className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition ${on ? 'border-[#C6FF1A]/60 bg-[#C6FF1A]/10' : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.05]'}`}>
        <span className="w-14 shrink-0 text-xs text-neutral-400">Ball {ball.number}</span>
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-white">{ball.label || 'Shot'}</span>
        <span className="text-xl font-bold text-white">{ball.score}</span>
      </button>
    </li>
  );
}

function Set({ title, balls, selected, onPick }: { title: string; balls: FilmBallRow[]; selected: number; onPick: (n: number) => void }) {
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (!playing || balls.length === 0) return;
    const timer = window.setTimeout(() => {
      if (at + 1 >= balls.length) { setPlaying(false); return; }
      setAt(at + 1);
      onPick(balls[at + 1].number);
    }, REEL_MS);
    return () => window.clearTimeout(timer);
  }, [playing, at, balls, onPick]);
  if (balls.length === 0) return null;
  return (
    <section aria-label={title} className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        <button type="button" className="min-h-[44px] px-2 text-sm font-medium text-[#C6FF1A]"
          onClick={() => { if (playing) { setPlaying(false); return; } setAt(0); onPick(balls[0].number); setPlaying(true); }}>
          {playing ? 'Stop' : 'Play'}
        </button>
      </div>
      <ul className="space-y-2">{balls.map((b) => <Row key={b.number} ball={b} on={b.number === selected} onPick={(n) => { setPlaying(false); onPick(n); }} />)}</ul>
    </section>
  );
}

export function FilmBalls({ balls, selected, onPick }: { balls: FilmBallRow[]; selected: number; onPick: (number: number) => void }) {
  const { best, worst } = pickBestWorst(balls);
  const withLabel = (list: FilmBall[]) => list.map((b) => balls.find((x) => x.number === b.number)!);
  return (
    <div className="space-y-5">
      <p className="text-sm text-neutral-300">{balls.length} {balls.length === 1 ? 'ball' : 'balls'} filmed. Tap any ball to see it in full.</p>
      <Set title={`Best ${best.length}`} balls={withLabel(best)} selected={selected} onPick={onPick} />
      <Set title={`Work on ${worst.length}`} balls={withLabel(worst)} selected={selected} onPick={onPick} />
      <section aria-label="All balls" className="space-y-2">
        <h3 className="text-sm font-semibold text-white">All balls</h3>
        <ul className="grid gap-2 sm:grid-cols-2">{balls.map((b) => <Row key={b.number} ball={b} on={b.number === selected} onPick={onPick} />)}</ul>
      </section>
    </div>
  );
}
