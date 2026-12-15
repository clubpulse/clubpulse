// A realistic top-down cricket ground. Children are drawn in ground metres (x off side to the right, y towards the
// bowler, which is up the screen). Grass is mown in stripes, the pitch is worn, and the rope and the 30-yard ring are marked.
// `angled` tips the ground back in perspective for the replay.

import type { CSSProperties, ReactNode } from 'react';
import { INNER_RING_RADIUS, POPPING_CREASE_Y_BATTER, POPPING_CREASE_Y_BOWLER, STUMPS_Y_BATTER, STUMPS_Y_BOWLER } from '@/lib/net-lab/contest/constants';

export const GROUND_PAD = 6;

export function GroundSvg({ boundary, angled = false, children, label, style, svgRef, ...events }: {
  boundary: number; angled?: boolean; children?: ReactNode; label: string; style?: CSSProperties;
  svgRef?: React.Ref<SVGSVGElement>;
} & Pick<React.SVGProps<SVGSVGElement>, 'onPointerMove' | 'onPointerUp' | 'onPointerLeave' | 'onPointerCancel'>) {
  const R = boundary, S = R + GROUND_PAD, id = `g${Math.round(R)}${angled ? 'a' : 't'}`;
  const stripes = Array.from({ length: 12 }, (_, i) => i);
  const wrap: CSSProperties = angled ? { perspective: '900px', ...style } : { ...style };
  return (
    <div style={wrap}>
      <svg ref={svgRef} role="img" aria-label={label} viewBox={`${-S} ${-S} ${2 * S} ${2 * S}`}
        style={{ display: 'block', width: '100%', height: 'auto', touchAction: 'none', transform: angled ? 'rotateX(52deg) scale(1.08)' : undefined, transformOrigin: '50% 60%' }} {...events}>
        <defs>
          <radialGradient id={`${id}-grass`} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#3E7D2E" /><stop offset="70%" stopColor="#2F6A25" /><stop offset="100%" stopColor="#245A1E" />
          </radialGradient>
          <clipPath id={`${id}-clip`}><circle r={R} /></clipPath>
          <linearGradient id={`${id}-pitch`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#CDBE8E" /><stop offset="50%" stopColor="#D8CA9C" /><stop offset="100%" stopColor="#C6B685" />
          </linearGradient>
          <filter id={`${id}-soft`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="0.5" /></filter>
        </defs>
        <rect x={-S} y={-S} width={2 * S} height={2 * S} fill="#0A1024" />
        <g transform="scale(1,-1)">
          <circle r={R + 1.2} fill="#14301A" />
          <circle r={R} fill={`url(#${id}-grass)`} />
          <g clipPath={`url(#${id}-clip)`}>
            {stripes.map((i) => (i % 2 === 0 ? <rect key={i} x={-R} y={-R + (i * 2 * R) / 12} width={2 * R} height={(2 * R) / 12} fill="#ffffff" opacity="0.045" /> : null))}
            {/* worn patches at each end of the pitch */}
            <ellipse cx="0" cy={STUMPS_Y_BATTER + 1.5} rx="3.2" ry="2.6" fill="#8A7B4F" opacity="0.35" filter={`url(#${id}-soft)`} />
            <ellipse cx="0" cy={STUMPS_Y_BOWLER - 1.5} rx="3.2" ry="2.6" fill="#8A7B4F" opacity="0.3" filter={`url(#${id}-soft)`} />
          </g>
          {/* 30-yard ring, dashed */}
          <circle r={INNER_RING_RADIUS} fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="0.35" strokeDasharray="1.6 1.6" />
          {/* the rope */}
          <circle r={R} fill="none" stroke="#000000" strokeOpacity="0.25" strokeWidth="1.6" />
          <circle r={R} fill="none" stroke="#F4F1E6" strokeWidth="0.7" />
          {/* the pitch */}
          <rect x="-1.52" y={STUMPS_Y_BATTER - 1.2} width="3.04" height={STUMPS_Y_BOWLER - STUMPS_Y_BATTER + 2.4} rx="0.5" fill={`url(#${id}-pitch)`} />
          <rect x="-1.52" y={STUMPS_Y_BATTER - 1.2} width="3.04" height={STUMPS_Y_BOWLER - STUMPS_Y_BATTER + 2.4} rx="0.5" fill="none" stroke="#7A6C42" strokeOpacity="0.35" strokeWidth="0.15" />
          {[POPPING_CREASE_Y_BATTER, POPPING_CREASE_Y_BOWLER].map((y) => <line key={y} x1="-1.4" x2="1.4" y1={y} y2={y} stroke="#FFFFFF" strokeWidth="0.14" />)}
          {[STUMPS_Y_BATTER, STUMPS_Y_BOWLER].map((y) => (
            <g key={y}>
              <line x1="-1.4" x2="1.4" y1={y} y2={y} stroke="#FFFFFF" strokeWidth="0.14" />
              <rect x="-0.114" y={y - 0.12} width="0.228" height="0.24" fill="#F4E3B0" />
            </g>
          ))}
          {children}
        </g>
      </svg>
    </div>
  );
}

/** A fielder from above: a shadow, shoulders and arms in the team shirt turned to face the batter, a head. The keeper wears a darker kit, the bowler a lighter one.
 *  `label` is drawn upright (the ground is drawn flipped, so the text is flipped back). */
export function Player({ x, y, role = 'fielder', active = false, size = 1, label, faces = { x: 0, y: STUMPS_Y_BATTER } }: {
  x: number; y: number; role?: 'fielder' | 'keeper' | 'bowler'; active?: boolean; size?: number; label?: string; faces?: { x: number; y: number };
}) {
  const shirt = role === 'keeper' ? '#B8860B' : role === 'bowler' ? '#E8E2D0' : '#2447A8';
  const turn = (Math.atan2(faces.y - y, faces.x - x) * 180) / Math.PI; // 0 = facing right; shoulders run across this
  return (
    <g transform={`translate(${x} ${y})`}>
      <g transform={`scale(${size})`}>
        <ellipse cx="0.35" cy="-0.3" rx="1.6" ry="1.1" fill="#000" opacity="0.28" />
        {active && <circle r="2.1" fill="none" stroke="#D0112B" strokeWidth="0.35" />}
        <g transform={`rotate(${turn + 90})`}>
          <ellipse cx="-1.25" cy="0.35" rx="0.38" ry="0.7" fill={shirt} stroke="#0A1024" strokeWidth="0.1" />
          <ellipse cx="1.25" cy="0.35" rx="0.38" ry="0.7" fill={shirt} stroke="#0A1024" strokeWidth="0.1" />
          <ellipse rx="1.3" ry="0.85" fill={shirt} stroke="#0A1024" strokeWidth="0.12" />
        </g>
        <circle cx="0" cy="0" r="0.62" fill={role === 'bowler' ? '#C99872' : '#C99872'} stroke="#0A1024" strokeWidth="0.1" />
        <circle cx="0" cy="0" r="0.62" fill="#0A1024" opacity={role === 'keeper' ? 0.0 : 0.18} />
      </g>
      {label && <text transform="scale(1,-1)" y="4.6" textAnchor="middle" fontSize="2.7" fontWeight="600" fill="#fff" stroke="#0A1024" strokeWidth="0.55" paintOrder="stroke" style={{ fontFamily: 'Inter, sans-serif' }}>{label}</text>}
    </g>
  );
}
