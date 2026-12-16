// The pitch from above, bowler on the left and batter on the right (off side up): where the ball pitched.
// Realistic colours: worn pitch, mown grass, the batter's popping crease and both sets of stumps.
import { POPPING_CREASE_Y_BATTER, STUMPS_Y_BATTER, STUMPS_Y_BOWLER, STUMP_HALF_WIDTH } from '@/lib/net-lab/contest/constants';
import type { Outcome } from '@/lib/net-lab/contest/types';

const COLOUR: Record<string, string> = { '6': '#F8509A', '4': '#F8509A', bowled: '#D0112B', caught: '#D0112B', lbw: '#D0112B', dot: '#F0E2BE', wide: '#8A93B2', 'no-ball': '#8A93B2' };
const colourOf = (o: Outcome) => COLOUR[o] ?? '#C6FF1A';

export function PitchMap({ balls, label = 'Where it pitched', size = 'small' }: { balls: Array<{ x: number; y: number; outcome: Outcome }>; label?: string; size?: 'small' | 'large' }) {
  const len = STUMPS_Y_BOWLER - STUMPS_Y_BATTER, w = 3.04, pad = 0.7;
  return (
    <svg role="img" aria-label={label} viewBox={`${-pad} ${-w / 2 - pad} ${len + 2 * pad} ${w + 2 * pad}`} style={{ width: size === 'large' ? 240 : 132, height: 'auto', display: 'block' }}>
      <rect x={-pad} y={-w / 2 - pad} width={len + 2 * pad} height={w + 2 * pad} rx="0.5" fill="#2F6A25" />
      <rect x="0" y={-w / 2} width={len} height={w} fill="#D8CA9C" />
      {[0, len].map((x) => <rect key={x} x={x - 0.12} y={-STUMP_HALF_WIDTH} width="0.24" height={STUMP_HALF_WIDTH * 2} fill="#F4E3B0" />)}
      <line y1={-w / 2} y2={w / 2} x1={STUMPS_Y_BOWLER - POPPING_CREASE_Y_BATTER} x2={STUMPS_Y_BOWLER - POPPING_CREASE_Y_BATTER} stroke="#fff" strokeWidth="0.1" />
      {balls.map((b, i) => <circle key={i} cx={STUMPS_Y_BOWLER - b.y} cy={-b.x} r="0.3" fill={colourOf(b.outcome)} stroke="#0A1024" strokeWidth="0.07" />)}
    </svg>
  );
}
