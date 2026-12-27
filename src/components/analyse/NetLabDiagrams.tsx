'use client';

import type { CSSProperties } from 'react';
import {
  LENGTHS, LENGTH_LABEL, LINES, LINE_LABEL, groupCount, wagonEnd,
  type NetLabBall,
} from '@/lib/net-lab/model';

const INK = 'rgba(232,237,245,0.85)';
const QUIET = 'rgba(232,237,245,0.45)';
const LINE = 'rgba(255,255,255,0.16)';

export function PitchMap({ balls, hand, selected, onSelect }: {
  balls: NetLabBall[];
  hand: 'RHB' | 'LHB';
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const placed = balls.filter((ball) => ball.pitch);
  const lineText = groupCount(balls.map((ball) => ball.line), LINES, (key) => LINE_LABEL[key as keyof typeof LINE_LABEL]);
  const lengthText = groupCount(balls.map((ball) => ball.length), LENGTHS, (key) => LENGTH_LABEL[key as keyof typeof LENGTH_LABEL]);
  return (
    <figure style={frame}>
      <figcaption style={caption}>Pitch map</figcaption>
      <svg viewBox="0 0 160 250" aria-label={`Pitch map for a ${hand}. ${placed.length} balls placed.`}>
        <rect x="46" y="18" width="68" height="210" rx="4" fill="rgba(198,255,26,0.08)" stroke={LINE} />
        <line x1="46" y1="46" x2="114" y2="46" stroke={LINE} />
        <line x1="46" y1="200" x2="114" y2="200" stroke={LINE} />
        {[70, 80, 90].map((x) => <line key={`b${x}`} x1={x} y1="14" x2={x} y2="22" stroke={INK} strokeWidth="1.4" />)}
        {[70, 80, 90].map((x) => <line key={`w${x}`} x1={x} y1="224" x2={x} y2="232" stroke={QUIET} strokeWidth="1.4" />)}
        <text x="80" y="12" textAnchor="middle" fill={QUIET} fontSize="8">Batter</text>
        {placed.map((ball) => {
          const x = 46 + ball.pitch!.x * 68;
          const y = 18 + ball.pitch!.y * 210;
          const on = ball.id === selected;
          return (
            <g key={ball.id} role="button" tabIndex={0} aria-label={ball.label} onClick={() => onSelect(ball.id)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(ball.id); } }} style={{ cursor: 'pointer' }}>
              <circle cx={x} cy={y} r={on ? 7 : 5.5} fill={ball.colour} stroke={on ? '#fff' : 'transparent'} strokeWidth="1.5" />
              <text x={x} y={y + 2.4} textAnchor="middle" fontSize="6" fill="#0A1024" fontWeight="700">{ball.label}</text>
            </g>
          );
        })}
      </svg>
      <p style={note}>{lineText || 'Line appears as each ball is read.'}</p>
      <p style={note}>{lengthText || 'Length appears as each ball is read.'}</p>
      {hand === 'LHB' && <p style={note}>Left-hander: off side is on the right.</p>}
    </figure>
  );
}

export function WagonWheel({ balls, hand, selected, onSelect }: {
  balls: NetLabBall[];
  hand: 'RHB' | 'LHB';
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const shots = balls.filter((ball) => ball.wagonDeg !== null);
  return (
    <figure style={frame}>
      <figcaption style={caption}>Wagon wheel</figcaption>
      <svg viewBox="0 0 220 220" aria-label="Wagon wheel. Simulated, projected shots.">
        <ellipse cx="110" cy="110" rx="96" ry="96" fill="rgba(198,255,26,0.06)" stroke={LINE} />
        <ellipse cx="110" cy="110" rx="62" ry="78" fill="none" stroke={LINE} />
        <rect x="102" y="78" width="16" height="64" rx="2" fill="rgba(239,200,74,0.18)" stroke={LINE} />
        <text x="110" y="28" textAnchor="middle" fill={QUIET} fontSize="8">Straight</text>
        {shots.map((ball) => {
          const end = wagonEnd(ball.wagonDeg!, hand, 88);
          const on = ball.id === selected;
          return (
            <g key={ball.id} role="button" tabIndex={0} aria-label={ball.label} onClick={() => onSelect(ball.id)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(ball.id); } }} style={{ cursor: 'pointer' }}>
              <line x1="110" y1="110" x2={110 + end.x} y2={110 + end.y} stroke={ball.colour} strokeWidth={on ? 3 : 1.6} strokeLinecap="round" />
              <circle cx={110 + end.x} cy={110 + end.y} r={on ? 5 : 3.5} fill={ball.colour} />
            </g>
          );
        })}
      </svg>
      <p style={note}>Simulated / projected</p>
    </figure>
  );
}

const frame: CSSProperties = {
  margin: 0,
  background: '#121A36',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: 16,
  padding: 12,
};
const caption: CSSProperties = {
  fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif",
  fontWeight: 700,
  fontSize: 14,
  color: '#fff',
  marginBottom: 8,
};
const note: CSSProperties = {
  margin: '6px 0 0',
  fontSize: 12,
  color: 'rgba(232,237,245,0.55)',
  fontFamily: "'Inter', sans-serif",
};
