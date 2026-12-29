'use client';
import { useRef } from 'react';
import { useLabelSize } from '../graphics/useLabelSize';
/* Sports-data graphics for the homepage. Static SVG, labelled illustrative wherever they are used.
   Built as data compositions (bands, axes, legends, numbered marks), not as line drawings. */

const INK = '#F5F4EF';
const FAINT = 'rgba(245,244,239,.55)';
const GRID = 'rgba(245,244,239,.14)';

/** Length bands measured from the batter's stumps, in metres. */
const BANDS: ReadonlyArray<readonly [string, number, number]> = [
  ['Yorker', 0, 2], ['Full', 2, 4], ['Good', 4, 6], ['Back of a length', 6, 8], ['Short', 8, 20.12],
];
const PX = 23.86; /* pixels per metre on the pitch strip */
const STUMPS_Y = 520;
const yFor = (m: number) => STUMPS_Y - m * PX;

/** Where six synthetic deliveries pitched: [x, metres from the batter's stumps, outcome]. */
const BALLS: ReadonlyArray<readonly [number, number, 'dot' | 'run' | 'four' | 'wicket']> = [
  [205, 3.0, 'run'], [222, 5.2, 'dot'], [198, 4.2, 'four'], [236, 7.1, 'dot'], [190, 2.2, 'run'], [214, 6.0, 'wicket'],
];
const OUTCOME: Record<'dot' | 'run' | 'four' | 'wicket', string> = { dot: '#8A9199', run: '#FBBF24', four: '#C6FF1A', wicket: '#F472B6' };

export function DeliveryMap() {
  const ref = useRef<SVGSVGElement>(null);
  const fs = useLabelSize(ref, 420);
  return (
    <svg ref={ref} viewBox="0 0 420 560" role="img" aria-label="Illustrative delivery map: where six deliveries pitched, by length band" style={{ width: '100%', height: 'auto', display: 'block' }}>
      <rect x="150" y={yFor(20.12)} width="120" height={20.12 * PX} fill="rgba(245,244,239,.05)" />
      {BANDS.map(([name, a, b], i) => {
        const y1 = yFor(Math.min(b, 20.12)), y0 = yFor(a);
        return (
          <g key={name}>
            {i % 2 === 0 ? <rect x="150" y={y1} width="120" height={y0 - y1} fill="rgba(245,244,239,.07)" /> : null}
            <line x1="120" x2="300" y1={y1} y2={y1} stroke={GRID} />
            <text x="112" y={Math.min(y0, 470) - 6 > y1 ? (y1 + Math.min(y0, y1 + 40)) / 2 + 5 : y1 + 17} textAnchor="end" fontSize={fs(17)} fill={FAINT} fontFamily="var(--font-inter), sans-serif">
              {name === 'Back of a length' ? (<><tspan x="112" dy={-fs(17) * 0.5}>Back of</tspan><tspan x="112" dy={fs(17) * 1.05}>a length</tspan></>) : name}
            </text>
            <text x="308" y={y0 - 4} fontSize={fs(16)} fill="rgba(245,244,239,.55)" fontFamily="var(--font-inter), sans-serif">{a} m</text>
          </g>
        );
      })}
      <rect x="150" y={yFor(20.12)} width="120" height={20.12 * PX} fill="none" stroke="rgba(245,244,239,.45)" strokeWidth="1.5" />
      {/* batter's and bowler's stumps */}
      {[0, 1, 2].map((i) => <line key={`b${i}`} x1={202 + i * 8} x2={202 + i * 8} y1={STUMPS_Y} y2={STUMPS_Y + 12} stroke={INK} strokeWidth="2" />)}
      {[0, 1, 2].map((i) => <line key={`w${i}`} x1={202 + i * 8} x2={202 + i * 8} y1={yFor(20.12) - 12} y2={yFor(20.12)} stroke={INK} strokeWidth="2" />)}
      <text x="210" y="22" textAnchor="middle" fontSize={fs(16)} fill={FAINT} fontFamily="var(--font-inter), sans-serif" letterSpacing="1.2">BOWLER</text>
      <text x="210" y="554" textAnchor="middle" fontSize={fs(16)} fill={FAINT} fontFamily="var(--font-inter), sans-serif" letterSpacing="1.2">BATTER</text>
      {BALLS.map(([x, m, o], i) => (
        <g key={i}>
          <path d={`M${206 + (i - 2.5) * 2} ${yFor(20.12) + 6} Q${(206 + x) / 2} ${(yFor(20.12) + yFor(m)) / 2} ${x} ${yFor(m)}`} fill="none" stroke={OUTCOME[o]} strokeOpacity=".4" strokeWidth="1.5" />
          <circle cx={x} cy={yFor(m)} r="12" fill={OUTCOME[o]} />
          <text x={x} y={yFor(m) + 5} textAnchor="middle" fontSize={fs(16)} fontWeight="700" fill="#0A1024" fontFamily="var(--font-inter), sans-serif">{i + 1}</text>
        </g>
      ))}
    </svg>
  );
}

/** Right-handed batter, bowler at the top. Angle is degrees clockwise from straight; length is a fraction of the boundary. */
const SHOTS: ReadonlyArray<readonly [number, number, 1 | 2 | 4 | 6]> = [
  [-75, .55, 1], [-42, .98, 4], [-18, .5, 2], [8, .62, 1], [28, .99, 4], [58, .62, 1], [104, .72, 2], [148, .46, 1], [-118, .98, 4], [172, 1, 6],
];
const SHOT_COL: Record<1 | 2 | 4 | 6, string> = { 1: INK, 2: '#FBBF24', 4: '#C6FF1A', 6: '#F472B6' };

export function ShotMap() {
  const ref = useRef<SVGSVGElement>(null);
  const fs = useLabelSize(ref, 400);
  const cx = 200, cy = 200, R = 170;
  return (
    <svg ref={ref} viewBox="0 0 400 440" role="img" aria-label="Illustrative scoring map: where ten shots went, by runs" style={{ width: '100%', height: 'auto', display: 'block' }}>
      <circle cx={cx} cy={cy} r={R} fill="rgba(245,244,239,.04)" stroke="rgba(245,244,239,.45)" strokeWidth="1.5" />
      <circle cx={cx} cy={cy} r={R * .56} fill="none" stroke={GRID} strokeDasharray="4 5" />
      {[0, 45, 90, 135].map((a) => <line key={a} x1={cx} y1={cy} x2={cx + R * Math.sin((a * Math.PI) / 180)} y2={cy - R * Math.cos((a * Math.PI) / 180)} stroke={GRID} />)}
      {[0, 45, 90, 135].map((a) => <line key={`o${a}`} x1={cx} y1={cy} x2={cx - R * Math.sin((a * Math.PI) / 180)} y2={cy + R * Math.cos((a * Math.PI) / 180)} stroke={GRID} />)}
      <rect x={cx - 6} y={cy - 24} width="12" height="48" fill="rgba(245,244,239,.18)" />
      {SHOTS.map(([a, l, r], i) => {
        const rad = (a * Math.PI) / 180;
        return <line key={i} x1={cx} y1={cy} x2={cx + R * l * Math.sin(rad)} y2={cy - R * l * Math.cos(rad)} stroke={SHOT_COL[r]} strokeWidth={r >= 4 ? 3 : 2} strokeLinecap="round" />;
      })}
      <text x={cx} y="21" textAnchor="middle" fontSize={fs(16)} fill={FAINT} fontFamily="var(--font-inter), sans-serif" letterSpacing="1.2">STRAIGHT</text>
      <text x="12" y={cy + 5} fontSize={fs(16)} fill={FAINT} fontFamily="var(--font-inter), sans-serif" letterSpacing="1.2">LEG SIDE</text>
      <text x="388" y={cy + 5} textAnchor="end" fontSize={fs(16)} fill={FAINT} fontFamily="var(--font-inter), sans-serif" letterSpacing="1.2">OFF SIDE</text>
      {([[1, '1'], [2, '2'], [4, '4'], [6, '6']] as const).map(([r, t], i) => (
        <g key={t} transform={`translate(${40 + i * 88} 428)`}>
          <line x1="0" x2="22" y1="0" y2="0" stroke={SHOT_COL[r]} strokeWidth="3" strokeLinecap="round" />
          <text x="30" y="5" fontSize={fs(16)} fill={INK} fontFamily="var(--font-inter), sans-serif">{t === '1' ? '1 run' : t + ' runs'}</text>
        </g>
      ))}
    </svg>
  );
}

export function OutcomeLegend() {
  const items: Array<[string, string]> = [['No run', OUTCOME.dot], ['Runs', OUTCOME.run], ['Four', OUTCOME.four], ['Wicket', OUTCOME.wicket]];
  return (
    <ul className="pub-legend" aria-label="Delivery outcomes">
      {items.map(([t, c]) => <li key={t}><i style={{ background: c }} aria-hidden="true" />{t}</li>)}
    </ul>
  );
}
