'use client';

// Net Lab pitch map and wagon wheel. Presentation only: the same props, the same coordinate mapping
// (x = 46 + pitch.x * 68, y = 18 + pitch.y * 210 on the pitch; wagonEnd for the rays), the same selection behaviour.
// Phase 06 gives them a broadcast treatment: mown grass, clay pitch, creases, stumps, labelled length bands and a legend.

import type { CSSProperties, KeyboardEvent } from 'react';
import {
  LENGTHS, LENGTH_LABEL, LINES, LINE_LABEL, RUN_COLOUR, WICKET_COLOUR, groupCount, wagonEnd,
  type NetLabBall,
} from '@/lib/net-lab/model';

const INK = 'rgba(245,244,239,0.88)';
const QUIET = 'rgba(245,244,239,0.82)';
const CREASE = 'rgba(245,244,239,0.9)';
const GRASS_A = '#1B3A2C';
const GRASS_B = '#17342A';
const CLAY = '#B9A57B';
const CLAY_WORN = '#A8946B';

// The length bands are the halves between the existing length positions (yorker 0.16, full 0.32, good 0.5, short 0.72),
// so a ball sits inside the band for its own length. They are labels, not a new classification.
const BAND_EDGES = [0, 0.24, 0.41, 0.61, 1];
const PITCH = { x: 46, y: 18, w: 68, h: 210 };

const press = (fire: () => void) => (event: KeyboardEvent) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); fire(); } };
// SVG attributes must match between server HTML and the client. Trig values otherwise hydrate as a one-ulp string/number mismatch.
const svgN = (n: number) => Math.round(n * 100) / 100;

function Legend() {
  const items: Array<[string, string]> = [['Dot', RUN_COLOUR[0]], ['1', RUN_COLOUR[1]], ['2 to 4', RUN_COLOUR[4]], ['6', RUN_COLOUR[6]], ['Wicket', WICKET_COLOUR]];
  return (
    <ul style={legend} aria-label="Marker colours">
      {items.map(([label, colour]) => (
        <li key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <span aria-hidden style={{ width: 9, height: 9, borderRadius: 9, background: colour, border: '1px solid rgba(255,255,255,0.6)' }} />{label}
        </li>
      ))}
    </ul>
  );
}

export function PitchMap({ balls, hand, selected, onSelect }: {
  balls: NetLabBall[];
  hand: 'RHB' | 'LHB';
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const placed = balls.filter((ball) => ball.pitch);
  const lineText = groupCount(balls.map((ball) => ball.line), LINES, (key) => LINE_LABEL[key as keyof typeof LINE_LABEL]);
  const lengthText = groupCount(balls.map((ball) => ball.length), LENGTHS, (key) => LENGTH_LABEL[key as keyof typeof LENGTH_LABEL]);
  const bandY = (f: number) => PITCH.y + f * PITCH.h;
  const bandLabels: Array<[string, number]> = LENGTHS.map((key, i) => [LENGTH_LABEL[key], (BAND_EDGES[i] + BAND_EDGES[i + 1]) / 2]);
  return (
    <figure style={frame}>
      <figcaption style={caption}>Pitch map</figcaption>
      <svg className="v8-nl-svg" viewBox="0 0 160 250" role="group" aria-label={`Pitch map for a ${hand}. ${placed.length} balls placed.`} style={{ display: 'block', width: '100%', height: 'auto', background: GRASS_A }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => <rect key={`g${i}`} x="0" y={i * 25} width="160" height="25" fill={i % 2 ? GRASS_B : GRASS_A} />)}
        <rect x={PITCH.x} y={PITCH.y} width={PITCH.w} height={PITCH.h} fill={CLAY} />
        <rect x={PITCH.x + 18} y={PITCH.y} width={PITCH.w - 36} height={PITCH.h} fill={CLAY_WORN} opacity="0.35" />
        {BAND_EDGES.slice(0, -1).map((edge, i) => (
          <rect key={`b${i}`} x={PITCH.x} y={bandY(edge)} width={PITCH.w} height={(BAND_EDGES[i + 1] - edge) * PITCH.h} fill={i % 2 ? 'rgba(16,18,17,0.10)' : 'transparent'} />
        ))}
        {BAND_EDGES.slice(1, -1).map((edge) => <line key={`e${edge}`} x1={PITCH.x} x2={PITCH.x + PITCH.w} y1={bandY(edge)} y2={bandY(edge)} stroke="rgba(16,18,17,0.28)" strokeDasharray="2 2" />)}
        {bandLabels.map(([label, f]) => <text key={label} x={PITCH.x - 4} y={bandY(f) + 2.5} textAnchor="end" fill={QUIET} fontSize="8" fontFamily="Inter, sans-serif">{label}</text>)}
        {/* creases: popping crease, bowling crease and return creases at each end */}
        {[46, 200].map((y) => <line key={`p${y}`} x1={PITCH.x - 4} y1={y} x2={PITCH.x + PITCH.w + 4} y2={y} stroke={CREASE} strokeWidth="1.1" />)}
        {[22, 224].map((y) => <line key={`w${y}`} x1={PITCH.x} y1={y} x2={PITCH.x + PITCH.w} y2={y} stroke={CREASE} strokeWidth="0.9" />)}
        {[[22, 46], [200, 224]].flatMap(([a, b]) => [51, 109].map((x) => <line key={`r${a}${x}`} x1={x} y1={a} x2={x} y2={b} stroke={CREASE} strokeWidth="0.9" />))}
        {/* stumps and bails at both ends */}
        {[[14, 22], [224, 232]].map(([a, b]) => (
          <g key={`s${a}`}>
            {[74, 80, 86].map((x) => <rect key={x} x={x - 0.9} y={a} width="1.8" height={b - a} fill="#EFE6CF" />)}
            <line x1="74" x2="86" y1={a === 14 ? a + 1 : b - 1} y2={a === 14 ? a + 1 : b - 1} stroke="#EFE6CF" strokeWidth="0.8" />
          </g>
        ))}
        <text x="80" y="9" textAnchor="middle" fill={QUIET} fontSize="8.5" fontFamily="Inter, sans-serif">Batter</text>
        <text x="80" y="246" textAnchor="middle" fill={QUIET} fontSize="8.5" fontFamily="Inter, sans-serif">Bowler</text>
        {placed.map((ball) => {
          const x = PITCH.x + ball.pitch!.x * PITCH.w;
          const y = PITCH.y + ball.pitch!.y * PITCH.h;
          const on = ball.id === selected;
          return (
            <g key={ball.id} role="button" tabIndex={0} aria-label={ball.label} aria-pressed={on} onClick={() => onSelect(ball.id)} onKeyDown={press(() => onSelect(ball.id))} style={{ cursor: 'pointer', outline: 'none' }}>
              {on && <circle cx={x} cy={y} r="10" fill="none" stroke="#fff" strokeWidth="1" opacity="0.7" />}
              <circle cx={x} cy={y} r={on ? 7 : 5.5} fill={ball.colour} stroke={on ? '#fff' : 'rgba(16,18,17,0.7)'} strokeWidth={on ? 1.5 : 0.8} />
              <text x={x} y={y + 2.4} textAnchor="middle" fontSize="7" fill="#101211" stroke="#F5F4EF" strokeWidth="1.4" paintOrder="stroke" fontWeight="700" fontFamily="Inter, sans-serif">{ball.label.replace(/^Ball\s+/, '')}</text>
            </g>
          );
        })}
      </svg>
      <Legend />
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
  // Off side is where a positive angle points (see wagonEnd), so the side labels follow the same rule as the rays.
  const offRight = wagonEnd(90, hand, 1).x > 0;
  return (
    <figure style={frame}>
      <figcaption style={caption}>Wagon wheel</figcaption>
      <svg className="v8-nl-svg" viewBox="0 -6 220 226" role="group" aria-label="Wagon wheel. Simulated, projected shots." style={{ display: 'block', width: '100%', height: 'auto', background: '#0B1512' }}>
        <defs>
          <clipPath id="wagon-ground"><circle cx="110" cy="110" r="96" /></clipPath>
        </defs>
        <circle cx="110" cy="110" r="100" fill="#0B1512" />
        <g clipPath="url(#wagon-ground)">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => <rect key={i} x={14 + i * 16} y="14" width="16" height="192" fill={i % 2 ? GRASS_B : GRASS_A} />)}
        </g>
        <ellipse cx="110" cy="110" rx="62" ry="78" fill="none" stroke="rgba(245,244,239,0.28)" strokeDasharray="3 3" />
        <circle cx="110" cy="110" r="96" fill="none" stroke={CREASE} strokeWidth="1.6" />
        <rect x="102" y="78" width="16" height="64" rx="1.5" fill={CLAY} stroke="rgba(16,18,17,0.4)" strokeWidth="0.6" />
        <text x="110" y="5" textAnchor="middle" fill={QUIET} fontSize="8.5" fontFamily="Inter, sans-serif">Straight</text>
        <text x={offRight ? 196 : 24} y="113" textAnchor={offRight ? 'end' : 'start'} fill={QUIET} fontSize="8" fontFamily="Inter, sans-serif">Off side</text>
        <text x={offRight ? 24 : 196} y="113" textAnchor={offRight ? 'start' : 'end'} fill={QUIET} fontSize="8" fontFamily="Inter, sans-serif">Leg side</text>
        {shots.map((ball) => {
          const end = wagonEnd(ball.wagonDeg!, hand, 88);
          const on = ball.id === selected;
          return (
            <g key={ball.id} role="button" tabIndex={0} aria-label={ball.label} aria-pressed={on} onClick={() => onSelect(ball.id)} onKeyDown={press(() => onSelect(ball.id))} style={{ cursor: 'pointer', outline: 'none' }}>
              <line x1="110" y1="110" x2={svgN(110 + end.x)} y2={svgN(110 + end.y)} stroke={ball.colour} strokeWidth={on ? 3 : 1.6} strokeLinecap="round" opacity={on || !selected ? 1 : 0.7} />
              <circle cx={svgN(110 + end.x)} cy={svgN(110 + end.y)} r={on ? 5 : 3.5} fill={ball.colour} stroke={on ? '#fff' : 'rgba(16,18,17,0.7)'} strokeWidth={on ? 1.5 : 0.8} />
            </g>
          );
        })}
      </svg>
      <Legend />
      <p style={note}>Simulated / projected</p>
    </figure>
  );
}

const frame: CSSProperties = {
  margin: 0,
  background: '#101211',
  borderTop: '3px solid #FBBF24',
  borderRadius: 0,
  padding: '16px 20px 20px',
};
const caption: CSSProperties = {
  fontFamily: "'Inter', sans-serif",
  fontWeight: 700,
  fontSize: 12,
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
  color: 'rgba(245,244,239,0.74)',
  marginBottom: 8,
};
const note: CSSProperties = {
  margin: '8px 0 0',
  fontSize: 13,
  color: 'rgba(245,244,239,0.72)',
  fontFamily: "'Inter', sans-serif",
};
const legend: CSSProperties = {
  display: 'flex', flexWrap: 'wrap', gap: '4px 12px', margin: '8px 0 0', padding: 0, listStyle: 'none',
  fontSize: 13, color: 'rgba(245,244,239,0.82)', fontFamily: "'Inter', sans-serif",
};
