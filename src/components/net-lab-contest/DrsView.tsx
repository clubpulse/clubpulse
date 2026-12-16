'use client';

// The DRS view for bowled, LBW and wide: a Hawk-Eye style review in the 3D scene. LBW plays four shots in under four seconds (behind the
// bowler for the pitching, side-on for the impact, low behind the stumps for the projected path and the zone, then it settles on the
// three result chips below). Skippable. Bowled and wide are one broadcast camera behind the bowler.
import type { BallCall, Format } from '@/lib/net-lab/contest/types';
import { drsTrack } from '@/lib/net-lab/contest/view';
import { useMemo } from 'react';
import type { BodyMotion } from '@/lib/net-lab/contest/body';
import type { BallMotion } from '@/lib/net-lab/contest/bodyspec';
import { motionFromKeys } from '@/lib/net-lab/contest/keys';
import { Scene3D } from './Scene3D';

/**
 * `motion` is this ball's own batter motion, and is passed only for people allowed it. With it, the batter re-enacts this ball: GVHMR's read of its clip, else
 * poses built from this ball's own keypoints (labelled "Approximate motion"), else a held stance with a note. The stock pose-based batter is not used for them.
 */
export function DrsView({ call, wideOffM = 0.89, wideLegM = 0.89, seek, hand, body, motion, camera }: { call: Pick<BallCall, 'outcome' | 'review' | 'evidence'>; wideOffM?: Format['wideOffM']; wideLegM?: Format['wideLegM']; seek?: number; hand?: Format['batterHand']; body?: BodyMotion | null; motion?: BallMotion; camera?: 'behind' | 'side-on' }) {
  const track = drsTrack(call, !!motion);
  const read = useMemo(() => {
    if (!motion) return null;
    if (motion.body) return { body: motion.body, note: null };
    const keyed = motion.keys ? motionFromKeys(motion.keys, hand === 'LHB' ? 'LHB' : 'RHB') : null;
    return keyed ? { body: keyed, note: 'Approximate motion' } : { body: null, note: 'No motion read for this ball' };
  }, [motion, hand]);
  if (!track) return null;
  const alt = track.mode === 'bowled' ? 'DRS view: the ball path into the stumps' : track.mode === 'wide' ? 'DRS view: the ball passing outside the wide guideline' : 'DRS review: pitching, impact and the projected path';
  const scene = <Scene3D mode="drs" label={alt} call={call} wide={{ off: wideOffM, leg: wideLegM }} seek={seek} hand={hand} body={read ? read.body : body} ownMotion={!!read} camera={camera} />;
  if (!read?.note) return scene;
  return (
    <div className="relative">
      {scene}
      <p role="note" className="pointer-events-none absolute bottom-2 left-2 rounded-full bg-[#0F1730]/85 px-2.5 py-1 text-[11px] font-semibold text-[#F0E2BE] ring-1 ring-white/10">{read.note}</p>
    </div>
  );
}
