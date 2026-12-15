'use client';

// Virtual ground replay: the shot flown over a realistic ground against the field, top down and angled. The ball runs along
// its real simulated flight (the same one the call was made from); the fielder who dealt with it lights up.
// Reduced motion: the whole path is drawn at once.

import { useEffect, useMemo, useRef, useState } from 'react';
import { BOUNDARY_RADIUS } from '@/lib/net-lab/contest/constants';
import type { BallCall, Field } from '@/lib/net-lab/contest/types';
import { GroundSvg, Player } from './GroundSvg';

const PLAYBACK = 0.6; // slower than life so the eye can follow it

export function Replay({ call, field, boundary = BOUNDARY_RADIUS, view = 'top', autoPlay = true, still = false }: {
  call: BallCall; field: Field; boundary?: number; view?: 'top' | 'angled'; autoPlay?: boolean; still?: boolean;
}) {
  const flight = call.flight;
  const total = useMemo(() => (call.endedAt ? Math.min(call.endedAt.t, flight?.stop.t ?? 0) || (flight?.stop.t ?? 0) : flight?.stop.t ?? 0), [call.endedAt, flight]);
  const [t, setT] = useState(still ? total : 0);
  const raf = useRef(0);

  useEffect(() => {
    if (still || !flight || !autoPlay) return;
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { raf.current = requestAnimationFrame(() => setT(total)); return () => cancelAnimationFrame(raf.current); }
    let start: number | null = null;
    const frame = (now: number) => {
      start ??= now;
      const elapsed = ((now - start) / 1000) * PLAYBACK;
      setT(Math.min(total, elapsed));
      if (elapsed < total) raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf.current);
  }, [flight, total, autoPlay, still]);

  const shown = useMemo(() => (flight ? flight.points.filter((p) => p.t <= (still ? total : t) + 1e-6) : []), [flight, t, still, total]);
  const head = shown[shown.length - 1];
  const path = shown.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
  const hero = call.endedAt?.fielderId;

  return (
    <GroundSvg boundary={boundary} angled={view === 'angled'} label={view === 'angled' ? 'The shot, angled view' : 'The shot, top view'}>
      {field.fielders.map((f) => <Player key={f.id} x={f.x} y={f.y} role={f.role} active={f.id === hero} size={2.3} />)}
      {path && <polyline points={path} fill="none" stroke="#C6FF1A" strokeWidth="0.7" strokeLinecap="round" strokeLinejoin="round" opacity="0.95" />}
      {head && (
        <g>
          <circle cx={head.x} cy={head.y} r="1.2" fill="#000" opacity="0.3" />
          <circle cx={head.x} cy={head.y + head.z * 0.18} r={1.1 + Math.min(head.z, 12) * 0.06} fill="#D0112B" stroke="#fff" strokeWidth="0.15" />
        </g>
      )}
      {call.endedAt && (still || t >= total) && (
        <circle cx={call.endedAt.x} cy={call.endedAt.y} r="2.2" fill="none" stroke={call.endedAt.kind === 'caught' ? '#D0112B' : '#F0E2BE'} strokeWidth="0.5" />
      )}
    </GroundSvg>
  );
}
