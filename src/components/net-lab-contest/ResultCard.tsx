'use client';

// The card for one ball, from the Net Lab design: the call big, one line of why, how sure we are, the picture that proves it
// (the shot on the ground, the DRS view, or the foot frame), the stats tiles, then Accept or Replay the call.
// Two columns from the large breakpoint: the picture on the left, the call and the stats on the right.
// Every number on it is read from the call. Nothing here is a fixed example.

import { LBW_NOTE } from '@/lib/net-lab/contest/copy';
import { ballLabel } from '@/lib/net-lab/contest/session';
import type { BallCall, Field, Format, Outcome, ReviewVerdict } from '@/lib/net-lab/contest/types';
import { impactLabel } from '@/lib/net-lab/contest/impact';
import { callFacts, footLabel, shotPoints } from '@/lib/net-lab/contest/view';
import { DrsView } from './DrsView';
import type { BallMotion } from '@/lib/net-lab/contest/bodyspec';
import { FootFrame } from './FootFrame';
import { Ground3D } from './Ground3D';
import { PitchMap } from './PitchMap';

export const OUTCOME_TITLE: Record<Outcome, string> = {
  'no-ball': 'No-ball', wide: 'Wide', dot: 'Dot ball', '1': 'One run', '2': 'Two runs', '3': 'Three runs', '4': 'Four', '6': 'Six',
  bowled: 'Bowled', caught: 'Caught', lbw: 'LBW',
};
const WICKETS = new Set<Outcome>(['bowled', 'caught', 'lbw']);
type Called = BallCall & { outcome: Outcome };

const panel = 'rounded-3xl bg-[#0F1730] p-4 text-white ring-1 ring-white/10 sm:p-5';
const label = 'text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8A93B2]';

export function ResultLoading({ fps, number }: { fps?: number | null; number?: number }) {
  return (
    <section aria-label="Reading the ball" aria-busy="true" className={`${panel} space-y-4`}>
      {number != null && <p className={label}>Ball {number}</p>}
      <h2 className="text-3xl font-extrabold leading-none" style={{ fontFamily: 'var(--font-syne, inherit)' }}>Reading the ball</h2>
      <p className="text-sm text-[#E7EBF8]">{fps ? `Following it frame by frame at ${Math.round(fps)} fps.` : 'Following it frame by frame.'}</p>
      <div className="h-2 overflow-hidden rounded-full bg-[#121A36]"><div className="nlc-load h-full w-1/3 rounded-full bg-[#C6FF1A]" /></div>
    </section>
  );
}

export function ResultEmpty({ number }: { number: number }) {
  return (
    <section aria-label="Waiting for the ball" className={`${panel} space-y-2`}>
      <p className={label}>Ball {number}</p>
      <h2 className="text-3xl font-extrabold leading-none text-[#F0E2BE]" style={{ fontFamily: 'var(--font-syne, inherit)' }}>Waiting for ball {number}</h2>
      <p className="text-sm text-[#8A93B2]">Bowl when you are ready. The call shows here.</p>
    </section>
  );
}

const verdictWord = (v: ReviewVerdict) => (v === 'umpires-call' ? "Umpire's call" : v === 'out' ? 'Hitting' : 'Missing');
const zoneWord = (z: string) => z.replace('-', ' ');

function Visual({ call, field, boundary, format, motion }: { call: Called; field: Field; boundary?: number; format: Partial<Format>; motion?: BallMotion }) {
  const hand = format.batterHand;
  if (call.outcome === 'no-ball' && (call.evidence.footMarginM != null || call.evidence.landingFrame != null))
    return <FootFrame marginM={call.evidence.footMarginM} frame={call.evidence.landingFrame} />;
  // for someone on this ball's own batter motion, a shot, a block or a leave is replayed too: the batter re-enacts it and the ball meets the bat or goes by
  const own = !!motion && !!call.evidence.bounce && !!call.evidence.track?.atBatter && call.outcome !== 'no-ball';
  if (call.outcome === 'bowled' || call.outcome === 'lbw' || call.outcome === 'wide' || own)
    return <DrsView call={call} wideOffM={format.wideOffM} wideLegM={format.wideLegM} hand={hand} motion={motion} />;
  const pts = shotPoints(call);
  return (
    <Ground3D label={pts.length ? 'The shot on the ground' : 'The field'} field={field} boundary={boundary} single height={320}
      shots={pts.length ? [{ points: pts, runs: call.runsOffBat, outcome: call.outcome }] : []} highlightId={call.endedAt?.fielderId} hand={hand} />
  );
}

export function ResultCard({ call, motion, field, boundary, format = {}, onAccept, onReplay, number }: {
  call: Called; /** This ball's own batter motion; present only for people allowed it (an empty one means no motion was read for this ball) */ motion?: BallMotion; field: Field; boundary?: number; format?: Partial<Format>; onAccept?: () => void; onReplay?: () => void; number?: number;
}) {
  const wicket = WICKETS.has(call.outcome);
  const accent = wicket ? '#D0112B' : call.outcome === '4' || call.outcome === '6' ? '#F8509A' : call.outcome === 'dot' ? '#F0E2BE' : '#C6FF1A';
  const sub = call.extras.noBall && call.runsOffBat ? `No-ball + ${call.runsOffBat} off the bat` : call.totalRuns > 0 && !wicket ? `${call.totalRuns} run${call.totalRuns === 1 ? '' : 's'}` : null;
  const facts = callFacts(call);
  const foot = footLabel(call.evidence.footMarginM);
  const tiles: Array<[string, string | null]> = call.outcome === 'no-ball'
    ? [['Front foot', foot], ['Frame', call.evidence.landingFrame != null ? String(call.evidence.landingFrame) : null]]
    : [['Pace', facts.pace != null ? `${facts.pace} km/h` : null], ['Line', facts.line], ['Length', facts.length]];
  const sure = Math.round(call.confidence * 100);
  return (
    <section aria-label="This ball" className={`${panel} lg:grid lg:grid-cols-2 lg:gap-6`}>
      <div className="mb-4 lg:mb-0"><Visual call={call} field={field} boundary={boundary} format={format} motion={motion} /></div>
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            {number != null && <p className={label}>Ball {number}</p>}
            <h2 className="text-4xl font-extrabold leading-none" style={{ fontFamily: 'var(--font-syne, inherit)', color: accent }}>{OUTCOME_TITLE[call.outcome]}</h2>
            {sub && <p className="mt-1 text-sm text-[#F0E2BE]">{sub}</p>}
          </div>
          <span className="rounded-full bg-[#121A36] px-3 py-1 text-sm font-bold" aria-label={`Scoreboard mark ${ballLabel(call)}`}>{ballLabel(call)}</span>
        </div>
        <p className="text-base text-[#E7EBF8]">{call.reason}</p>
        <p className="flex flex-wrap items-center gap-2 text-xs text-[#8A93B2]">
          <span className={`rounded-full px-2.5 py-1 font-bold ${call.needsConfirmation ? 'bg-[#F8509A]/20 text-[#F8509A]' : 'bg-[#C6FF1A]/15 text-[#C6FF1A]'}`}>{call.needsConfirmation ? 'Check this' : 'Confident'} · {sure}%</span>
          {call.needsConfirmation && <span>Not sure enough to call it alone.</span>}
        </p>

        {call.review && (
          <div className="rounded-2xl bg-[#121A36] p-3 text-sm">
            <p className={`${label} mb-2`}>{LBW_NOTE}</p>
            <ol className="grid grid-cols-3 gap-3 text-center">
              {([['Pitching', zoneWord(call.review.pitching.zone), call.review.pitching.verdict], ['Impact', zoneWord(call.review.impact.zone), call.review.impact.verdict], ['Wickets', verdictWord(call.review.wicket.verdict), call.review.wicket.verdict]] as const).map(([k, z, v]) => (
                <li key={k} className="rounded-2xl bg-[#0F1730] px-2 py-4">
                  <p className={label}>{k}</p>
                  <p className="mt-1 text-lg font-extrabold capitalize leading-tight">{z}</p>
                  <p className="mt-1 text-sm font-extrabold" style={{ color: v === 'out' ? '#D0112B' : v === 'umpires-call' ? '#F0E2BE' : '#C6FF1A' }}>{v === 'umpires-call' ? "Umpire's call" : v === 'out' ? 'Out' : 'Not out'}</p>
                </li>
              ))}
            </ol>
            {call.evidence.impact && (
              <p className="mt-3 text-center text-sm text-[#E7EBF8]">
                <span className={label}>Impact distance</span>{' '}<span className="font-extrabold">{impactLabel(call.evidence.impact)}</span>
                <span className="block text-xs text-[#8A93B2]">{call.evidence.impact.source === 'pose' ? "Measured at the batter's front pad." : 'No pose read, so the pad is taken at the popping crease and the call is less sure.'}</span>
              </p>
            )}
          </div>
        )}

        <dl className="grid grid-cols-2 gap-2">
          {tiles.map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-[#121A36] p-3"><dt className={label}>{k}</dt><dd className="text-xl font-extrabold">{v ?? 'Not read'}</dd></div>
          ))}
          <div className="rounded-2xl bg-[#121A36] p-3"><dt className={label}>Pitched</dt><dd className="mt-1"><PitchMap balls={call.evidence.bounce ? [{ ...call.evidence.bounce, outcome: call.outcome }] : []} /></dd></div>
        </dl>

        {call.needsConfirmation && (onAccept || onReplay) && (
          <div className="flex gap-2">
            {onAccept && <button type="button" onClick={onAccept} className="min-h-[48px] flex-1 rounded-full bg-[#C6FF1A] px-4 font-bold text-[#0A1024]">Accept</button>}
            {onReplay && <button type="button" onClick={onReplay} className="min-h-[48px] flex-1 rounded-full bg-transparent px-4 font-bold text-white ring-1 ring-white/25">Replay call</button>}
          </div>
        )}
      </div>
    </section>
  );
}
