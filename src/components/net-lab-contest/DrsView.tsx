'use client';

// The DRS view for bowled, LBW and wide: a Hawk-Eye style review in the 3D scene. LBW plays four shots in under four seconds (behind the
// bowler for the pitching, side-on for the impact, low behind the stumps for the projected path and the zone, then it settles on the
// three result chips below). Skippable. Bowled and wide are one broadcast camera behind the bowler.
import type { BallCall, Format } from '@/lib/net-lab/contest/types';
import { drsTrack } from '@/lib/net-lab/contest/view';
import { Scene3D } from './Scene3D';

/** The Hawk-Eye review: the ball's path, the stumps and the zone. It has no batter replay: a ball's own clip is replayed with overlays on the replay page. */
export function DrsView({ call, wideOffM = 0.89, wideLegM = 0.89, seek, hand, camera }: { call: Pick<BallCall, 'outcome' | 'review' | 'evidence'>; wideOffM?: Format['wideOffM']; wideLegM?: Format['wideLegM']; seek?: number; hand?: 'RHB' | 'LHB'; camera?: 'behind' | 'side-on' }) {
  const track = drsTrack(call, false);
  if (!track) return null;
  const alt = track.mode === 'bowled' ? 'DRS view: the ball path into the stumps' : track.mode === 'wide' ? 'DRS view: the ball passing outside the wide guideline' : 'DRS review: pitching, impact and the projected path';
  return <Scene3D mode="drs" label={alt} call={call} wide={{ off: wideOffM, leg: wideLegM }} seek={seek} hand={hand} camera={camera} />;
}
