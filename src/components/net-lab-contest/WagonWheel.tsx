// Where each shot went, from the middle: a line to the fielder or the rope, pink for boundaries, red for wickets.
import { BOUNDARY_RADIUS } from '@/lib/net-lab/contest/constants';
import type { Outcome } from '@/lib/net-lab/contest/types';

export function WagonWheel({ shots, boundary = BOUNDARY_RADIUS }: { shots: Array<{ x: number; y: number; runs: number; outcome: Outcome }>; boundary?: number }) {
  const S = boundary + 4;
  const colour = (s: { runs: number; outcome: Outcome }) => (['bowled', 'caught', 'lbw'].includes(s.outcome) ? '#D0112B' : s.runs >= 4 ? '#F8509A' : s.runs > 0 ? '#C6FF1A' : '#F0E2BE');
  return (
    <svg role="img" aria-label="Wagon wheel" viewBox={`${-S} ${-S} ${2 * S} ${2 * S}`} style={{ width: 160, height: 160 }}>
      <circle r={boundary} fill="#2F6A25" stroke="#F4F1E6" strokeWidth="1.2" />
      <circle r="27.43" fill="none" stroke="#fff" strokeOpacity="0.4" strokeWidth="0.6" strokeDasharray="2 2" />
      <rect x="-1.5" y="-10" width="3" height="20" fill="#D8CA9C" />
      <g transform="scale(1,-1)">
        {shots.map((s, i) => <line key={i} x1="0" y1="0" x2={s.x} y2={s.y} stroke={colour(s)} strokeWidth="1.2" strokeLinecap="round" />)}
      </g>
    </svg>
  );
}
