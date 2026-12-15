// The ground tipped back in perspective: mown stripes, rope, 30-yard ring, the pitch, upright players, and shots drawn as raised arcs
// with a shadow on the grass. Used for the shot replay, the batter's view of the field, the wagon wheel and the profiles.
// Everything is drawn from data: the field, the real simulated flights and where each ended.

import { useId } from 'react';
import { BOUNDARY_RADIUS, INNER_RING_RADIUS, PITCH_LENGTH, STUMPS_Y_BATTER } from '@/lib/net-lab/contest/constants';
import type { Field, Outcome } from '@/lib/net-lab/contest/types';
import { groundCamera, toPath, toPoints, type Pt } from '@/lib/net-lab/contest/view';

export type Shot3D = { points: Array<{ x: number; y: number; z: number }>; runs: number; outcome: Outcome; label?: string };
const wicket = (o: Outcome) => o === 'bowled' || o === 'caught' || o === 'lbw';
export const shotColour = (s: { runs: number; outcome: Outcome }) => (wicket(s.outcome) ? '#D0112B' : s.runs >= 4 ? '#F8509A' : s.runs > 0 ? '#C6FF1A' : '#F0E2BE');

const ring = (cam: (x: number, y: number, z?: number) => Pt, r: number): Pt[] => Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * Math.PI * 2; return cam(r * Math.cos(a), r * Math.sin(a)); });

export function Ground3D({ field, shots = [], boundary = BOUNDARY_RADIUS, labels = false, highlightId, height = 320, label, single = false }: {
  field?: Field | null; shots?: Shot3D[]; boundary?: number; labels?: boolean; highlightId?: string; height?: number; label: string; single?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const cam = groundCamera(height);
  const rope = ring(cam, boundary), out = ring(cam, boundary + 3), inner = ring(cam, INNER_RING_RADIUS);
  const stripes = Array.from({ length: 6 }, (_, k) => { const y = -boundary + k * (boundary / 3); return toPoints([cam(-boundary - 4, y), cam(boundary + 4, y), cam(boundary + 4, y + boundary / 6), cam(-boundary - 4, y + boundary / 6)]); });
  const pitch = toPoints([cam(-1.52, STUMPS_Y_BATTER - 1.2), cam(1.52, STUMPS_Y_BATTER - 1.2), cam(1.52, PITCH_LENGTH / 2 + 1.2), cam(-1.52, PITCH_LENGTH / 2 + 1.2)]);
  const people = [...(field?.fielders ?? [])].sort((a, b) => b.y - a.y); // far ones first so near ones draw on top
  const batter = field ? cam(0.4, STUMPS_Y_BATTER + 1.8) : null;
  const kit = (r: string) => (r === 'keeper' ? '#B8860B' : r === 'bowler' ? '#E8E2D0' : '#2447A8');
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 400 ${height}`} style={{ display: 'block', width: '100%', height: 'auto' }}>
      <defs>
        <radialGradient id={`${uid}g`} cx="50%" cy="45%" r="60%"><stop offset="0" stopColor="#52913A" /><stop offset=".8" stopColor="#3A7229" /><stop offset="1" stopColor="#2A5A1F" /></radialGradient>
        <linearGradient id={`${uid}p`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#C2B07D" /><stop offset="1" stopColor="#DACB9C" /></linearGradient>
        <clipPath id={`${uid}c`}><polygon points={toPoints(rope)} /></clipPath>
      </defs>
      <polygon points={toPoints(out)} fill="#122E17" />
      <polygon points={toPoints(rope)} fill={`url(#${uid}g)`} />
      <g clipPath={`url(#${uid}c)`}>{stripes.map((s, i) => (i % 2 === 0 ? <polygon key={i} points={s} fill="#fff" opacity="0.06" /> : null))}</g>
      <polygon points={toPoints(inner)} fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="5 4" />
      <polygon points={toPoints(rope)} fill="none" stroke="#F4F1E6" strokeWidth="2.4" />
      <polygon points={pitch} fill={`url(#${uid}p)`} />
      {shots.map((s, i) => {
        const g = s.points.map((p) => cam(p.x, p.y, 0)), a = s.points.map((p) => cam(p.x, p.y, p.z));
        const e = a[a.length - 1], ge = g[g.length - 1], col = shotColour(s), sw = single ? 3.6 : 2.6;
        if (!e || !ge) return null;
        return (
          <g key={i}>
            <path d={toPath(g)} fill="none" stroke="#000" strokeOpacity="0.28" strokeWidth={single ? 3 : 2} strokeLinecap="round" />
            <path d={toPath(a)} fill="none" stroke="#0A1024" strokeOpacity="0.55" strokeWidth={sw + 2.8} strokeLinecap="round" strokeLinejoin="round" />
            <path d={toPath(a)} fill="none" stroke={col} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
            <line x1={e[0]} y1={ge[1]} x2={e[0]} y2={e[1]} stroke={col} strokeOpacity="0.6" strokeWidth="1.2" strokeDasharray="2 2" />
            <circle cx={e[0]} cy={ge[1]} r={single ? 7 : 4.6} fill="none" stroke={col} strokeWidth="1.4" />
            <circle cx={e[0]} cy={e[1]} r={single ? 5.4 : 3.6} fill={col} stroke="#0A1024" strokeWidth="1.2" />
            {s.label && <text x={e[0]} y={e[1] - 9} textAnchor="middle" fontSize="12" fontWeight="800" fill="#fff" stroke="#0A1024" strokeWidth="3" paintOrder="stroke" style={{ fontFamily: 'Inter, sans-serif' }}>{s.label}</text>}
          </g>
        );
      })}
      {people.map((f) => {
        const p = cam(f.x, f.y), k = 0.95 / (1 - 0.0022 * -f.y);
        return (
          <g key={f.id}>
            <g transform={`translate(${p[0]} ${p[1]}) scale(${k})`}>
              <ellipse cx="2" cy="1" rx="7" ry="2.6" fill="#000" opacity="0.3" />
              <rect x="-4.6" y="-17" width="9.2" height="16" rx="4" fill={kit(f.role)} stroke="#0A1024" strokeWidth="0.9" />
              <circle cy="-20.5" r="3.6" fill="#C99872" stroke="#0A1024" strokeWidth="0.9" />
              {f.id === highlightId && <ellipse rx="10" ry="3.8" fill="none" stroke="#D0112B" strokeWidth="1.6" />}
            </g>
            {labels && f.role === 'fielder' && f.label && <text x={p[0]} y={p[1] + 12} textAnchor="middle" fontSize="10" fontWeight="600" fill="#fff" stroke="#0A1024" strokeWidth="2.6" paintOrder="stroke" style={{ fontFamily: 'Inter, sans-serif' }}>{f.label}</text>}
          </g>
        );
      })}
      {batter && (
        <g transform={`translate(${batter[0]} ${batter[1]}) scale(0.95)`}>
          <ellipse cx="2" cy="1" rx="7" ry="2.6" fill="#000" opacity="0.3" /><rect x="-4.6" y="-17" width="9.2" height="16" rx="4" fill="#F4F1E6" stroke="#0A1024" strokeWidth="0.9" /><circle cy="-20.5" r="3.6" fill="#2A2A2A" stroke="#0A1024" strokeWidth="0.9" />
        </g>
      )}
    </svg>
  );
}
