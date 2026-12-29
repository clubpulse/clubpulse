'use client';
import { useRef, type CSSProperties } from 'react';
import { useLabelSize } from './useLabelSize';

/**
 * Sports-data graphics built the way match analysts draw them: zones, axes, numbered deliveries, a legend and a plain label.
 * All data passed in or defaulted here is illustrative. Nothing is a measurement from a real player.
 */

export type Outcome = 'dot' | 'one' | 'run' | 'six' | 'wicket';
const COL: Record<Outcome, string> = { dot: '#9AA3B2', one: '#F1E27A', run: '#C6FF1A', six: '#FBBF24', wicket: '#F87171' };
const LABEL: Record<Outcome, string> = { dot: 'Dot', one: '1', run: '2 to 4', six: '6', wicket: 'Wicket' };
const FONT = 'var(--font-inter), system-ui, sans-serif';

function Legend({ x, y, items, size = 14 }: { x: number; y: number; items: Outcome[]; size?: number }) {
  const xs = items.reduce<number[]>((acc, o, i) => { acc.push(i === 0 ? x : acc[i - 1] + 26 + LABEL[items[i - 1]].length * 0.55 * size); return acc; }, []);
  return (
    <g fontFamily={FONT} fontSize={size} fill="#C9CDD6">
      {items.map((o, i) => (
        <g key={o} transform={`translate(${xs[i]},${y})`}><circle cx="5" cy="-5" r="5" fill={COL[o]} /><text x="16" y="0">{LABEL[o]}</text></g>
      ))}
    </g>
  );
}

export type Delivery = { n: number; x: number; y: number; o?: Outcome };
/** x: 0 (leg side edge of the pitch) to 1 (off side edge); y: 0 (batter's end) to 1 (bowler's end). */
const DEFAULT_BALLS: Delivery[] = [
  { n: 1, x: 0.52, y: 0.4, o: 'one' }, { n: 2, x: 0.5, y: 0.24, o: 'run' }, { n: 3, x: 0.6, y: 0.5, o: 'dot' },
  { n: 4, x: 0.36, y: 0.33, o: 'run' }, { n: 5, x: 0.5, y: 0.12, o: 'wicket' }, { n: 6, x: 0.42, y: 0.6, o: 'dot' },
];

/** Pitch map: where each delivery pitched, by length. Batter's end at the top, bowler's end at the bottom. */
export function PitchMapChart({ balls = DEFAULT_BALLS, className, style, title = 'Pitch map of six deliveries by length. Illustrative data.' }: { balls?: Delivery[]; className?: string; style?: CSSProperties; title?: string }) {
  const px = 148, pw = 110, top = 92, h = 380; // pitch rect
  const zones: Array<[string, number]> = [['Yorker', 0.08], ['Full', 0.24], ['Good length', 0.44], ['Short of a length', 0.64], ['Short', 0.84]];
  const lines = [0.16, 0.34, 0.54, 0.74];
  const ref = useRef<SVGSVGElement>(null);
  const fs = useLabelSize(ref, 300);
  return (
    <svg ref={ref} className={className} style={style} viewBox="0 0 300 560" role="img" aria-label={title} fontFamily={FONT}>
      <title>{title}</title>
      <rect width="300" height="560" fill="#12281F" />
      <text x="16" y="28" fontSize={fs(14)} fontWeight="700" letterSpacing="1.4" fill="#C6FF1A">PITCH MAP</text>
      <text x="16" y="48" fontSize={fs(14)} fill="#9FB3A8">Where each delivery pitched</text>
      {/* pitch */}
      <rect x={px} y={top} width={pw} height={h} fill="#B79F6E" />
      {lines.map((l) => <line key={l} x1={px - 14} x2={px + pw + 14} y1={top + h * l} y2={top + h * l} stroke="#F5F4EF" strokeOpacity=".55" strokeDasharray="5 5" />)}
      {/* creases and stumps */}
      <line x1={px - 16} x2={px + pw + 16} y1={top + 8} y2={top + 8} stroke="#F5F4EF" strokeWidth="2" />
      <line x1={px - 16} x2={px + pw + 16} y1={top + h - 8} y2={top + h - 8} stroke="#F5F4EF" strokeWidth="2" />
      {[0, 1, 2].map((i) => <rect key={i} x={px + pw / 2 - 11 + i * 10} y={top - 12} width="3" height="14" fill="#F5F4EF" />)}
      {[0, 1, 2].map((i) => <rect key={i} x={px + pw / 2 - 11 + i * 10} y={top + h - 2} width="3" height="14" fill="#F5F4EF" />)}
      {/* zone labels, left axis */}
      {zones.map(([z, f]) => <text key={z} x={px - 24} y={top + h * f + 4} textAnchor="end" fontSize={fs(14)} fill="#D9E2DC">{z}</text>)}
      <text x={px + pw / 2} y={top - 24} textAnchor="middle" fontSize={fs(14)} fontWeight="700" fill="#F5F4EF">Batter</text>
      <text x={px + pw / 2} y={top + h + 36} textAnchor="middle" fontSize={fs(14)} fontWeight="700" fill="#F5F4EF">Bowler</text>
      {balls.map((b) => (
        <g key={b.n} transform={`translate(${px + pw * b.x},${top + h * b.y})`}>
          <circle r="12" fill={COL[b.o ?? 'dot']} stroke="#101211" strokeWidth="2" />
          <text textAnchor="middle" y="5" fontSize={fs(14)} fontWeight="800" fill="#101211">{b.n}</text>
        </g>
      ))}
      <Legend x={16} y={532} items={['dot', 'one', 'run', 'six', 'wicket']} size={fs(14)} />
    </svg>
  );
}

export type Shot = { a: number; r: number; o?: Outcome };
/** a: degrees clockwise from straight (0 = straight, 90 = off side, -90 = leg side, 180 = behind); r: 0 to 1 of the boundary. */
const DEFAULT_SHOTS: Shot[] = [
  { a: -22, r: 0.86, o: 'run' }, { a: -4, r: 0.97, o: 'six' }, { a: 12, r: 0.9, o: 'run' },
  { a: 38, r: 0.72, o: 'one' }, { a: 62, r: 0.94, o: 'run' }, { a: 112, r: 0.5, o: 'one' },
];

/** Wagon wheel: where the runs went. Right-handed batter: straight at the top, leg side to the left, off side to the right. */
export function WagonWheelChart({ shots = DEFAULT_SHOTS, className, style, title = 'Wagon wheel of scoring shots by direction. Illustrative data.' }: { shots?: Shot[]; className?: string; style?: CSSProperties; title?: string }) {
  const cx = 150, cy = 296, R = 118;
  const pt = (a: number, r: number) => [cx + Math.sin((a * Math.PI) / 180) * R * r, cy - Math.cos((a * Math.PI) / 180) * R * r];
  const ref = useRef<SVGSVGElement>(null);
  const fs = useLabelSize(ref, 300);
  return (
    <svg ref={ref} className={className} style={style} viewBox="0 0 300 560" role="img" aria-label={title} fontFamily={FONT}>
      <title>{title}</title>
      <rect width="300" height="560" fill="#12281F" />
      <text x="16" y="28" fontSize={fs(14)} fontWeight="700" letterSpacing="1.4" fill="#C6FF1A">WAGON WHEEL</text>
      <text x="16" y="48" fontSize={fs(14)} fill="#9FB3A8">Where the runs went</text>
      <text x="16" y="66" fontSize={fs(14)} fill="#9FB3A8">Right-handed batter</text>
      <circle cx={cx} cy={cy} r={R} fill="#1B3A2D" stroke="#F5F4EF" strokeWidth="2" />
      <circle cx={cx} cy={cy} r={R * 0.62} fill="none" stroke="#F5F4EF" strokeOpacity=".5" strokeDasharray="5 5" />
      {[-90, -45, 0, 45, 90, 135, 180, 225].map((a) => { const [x, y] = pt(a, 1); return <line key={a} x1={cx} y1={cy} x2={x} y2={y} stroke="#F5F4EF" strokeOpacity=".12" />; })}
      <rect x={cx - 6} y={cy - 22} width="12" height="44" fill="#B79F6E" />
      {shots.map((s, i) => { const [x, y] = pt(s.a, s.r); return <g key={i}><line x1={cx} y1={cy} x2={x} y2={y} stroke={COL[s.o ?? 'run']} strokeWidth="2.5" /><circle cx={x} cy={y} r="6" fill={COL[s.o ?? 'run']} stroke="#101211" strokeWidth="1.5" /></g>; })}
      <text x={cx} y={cy - R - 14} textAnchor="middle" fontSize={fs(14)} fontWeight="700" fill="#F5F4EF">Straight</text>
      <text x={cx - R + 10} y={cy + 20} textAnchor="start" fontSize={fs(14)} fill="#D9E2DC">Leg side</text>
      <text x={cx + R - 10} y={cy + 20} textAnchor="end" fontSize={fs(14)} fill="#D9E2DC">Off side</text>
      <text x={cx} y={cy + R + 28} textAnchor="middle" fontSize={fs(14)} fill="#D9E2DC">Behind the wicket</text>
      <text x={cx + 8} y={cy + R * 0.62 + 18} fontSize={fs(14)} fill="#9FB3A8">Inner ring</text>
      <Legend x={16} y={532} items={['one', 'run', 'six']} size={fs(14)} />
    </svg>
  );
}
