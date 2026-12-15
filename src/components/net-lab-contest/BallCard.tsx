'use client';

// The calm card for one ball: the outcome big, one line of why, and a little evidence (landing frame, pitch map dot,
// virtual-ground replay). Low confidence: show it, let the players accept it or replay the ball.

import { LBW_NOTE } from '@/lib/net-lab/contest/copy';
import { ballLabel, type PlayedBall } from '@/lib/net-lab/contest/session';
import type { BallCall, Field, Outcome } from '@/lib/net-lab/contest/types';
import { PitchMap } from './PitchMap';
import { Replay } from './Replay';

export const OUTCOME_TITLE: Record<Outcome, string> = {
  'no-ball': 'No-ball', wide: 'Wide', dot: 'Dot ball', '1': 'One run', '2': 'Two runs', '3': 'Three runs', '4': 'Four', '6': 'Six',
  bowled: 'Bowled', caught: 'Caught', lbw: 'LBW',
};
const WICKETS = new Set<Outcome>(['bowled', 'caught', 'lbw']);

export function BallCard({ call, field, boundary, onAccept, onReplay, still = false, number }: {
  call: BallCall & { outcome: Outcome }; field: Field; boundary?: number; onAccept?: () => void; onReplay?: () => void; still?: boolean; number?: number;
}) {
  const wicket = WICKETS.has(call.outcome);
  const accent = wicket ? '#D0112B' : call.outcome === '4' || call.outcome === '6' ? '#F8509A' : '#C6FF1A';
  const sub = call.extras.noBall && call.runsOffBat ? `No-ball + ${call.runsOffBat} off the bat` : call.totalRuns > 0 && !wicket ? `${call.totalRuns} run${call.totalRuns === 1 ? '' : 's'}` : null;
  const margin = call.evidence.footMarginM;
  return (
    <section aria-label="This ball" className="rounded-2xl bg-[#0F1730] p-4 text-white shadow-lg ring-1 ring-white/10">
      <div className="flex items-start justify-between gap-3">
        <div>
          {number != null && <p className="text-xs uppercase tracking-wide text-[#8A93B2]">Ball {number}</p>}
          <h2 className="text-4xl font-extrabold leading-none" style={{ fontFamily: 'var(--font-syne, inherit)', color: accent }}>{OUTCOME_TITLE[call.outcome]}</h2>
          {sub && <p className="mt-1 text-sm text-[#F0E2BE]">{sub}</p>}
        </div>
        <span className="rounded-full bg-[#121A36] px-3 py-1 text-sm font-bold" aria-label={`Scoreboard mark ${ballLabel(call)}`}>{ballLabel(call)}</span>
      </div>
      <p className="mt-3 text-base text-[#E7EBF8]">{call.reason}</p>
      <p className="mt-1 text-xs text-[#8A93B2]">Confidence {Math.round(call.confidence * 100)}%{call.needsConfirmation ? ', not sure enough to call it alone' : ''}</p>

      <div className="mt-4 grid grid-cols-[auto_1fr] items-start gap-4">
        <div className="space-y-3">
          <div>
            <p className="mb-1 text-[11px] uppercase tracking-wide text-[#8A93B2]">Front foot</p>
            <div className="rounded-lg bg-[#121A36] px-3 py-2 text-sm">
              {call.evidence.landingFrame != null ? <>Frame {call.evidence.landingFrame}<br /></> : null}
              {margin == null ? 'Not read' : margin < 0 ? `${Math.round(-margin * 1000)} mm over` : `${Math.round(margin * 1000)} mm behind`}
            </div>
          </div>
          <div>
            <p className="mb-1 text-[11px] uppercase tracking-wide text-[#8A93B2]">Pitch</p>
            <PitchMap balls={call.evidence.bounce ? [{ ...call.evidence.bounce, outcome: call.outcome }] : []} />
          </div>
        </div>
        <div>
          <p className="mb-1 text-[11px] uppercase tracking-wide text-[#8A93B2]">{call.flight ? 'The shot' : 'On the ground'}</p>
          <Replay call={call} field={field} boundary={boundary} still={still} autoPlay={!still} />
        </div>
      </div>

      {call.review && (
        <div className="mt-4 rounded-xl bg-[#121A36] p-3 text-sm">
          <p className="mb-2 text-[11px] uppercase tracking-wide text-[#8A93B2]">{LBW_NOTE}</p>
          <ol className="space-y-1">
            <li><b>Pitching</b>: {call.review.pitching.zone.replace('-', ' ')}, {call.review.pitching.verdict.replace('-', ' ')}</li>
            <li><b>Impact</b>: {call.review.impact.zone.replace('-', ' ')}, {call.review.impact.verdict.replace('-', ' ')}</li>
            <li><b>Wickets</b>: {call.review.wicket.verdict.replace('-', ' ')}</li>
          </ol>
        </div>
      )}

      {call.needsConfirmation && (onAccept || onReplay) && (
        <div className="mt-4 flex gap-2">
          {onAccept && <button type="button" onClick={onAccept} className="min-h-[44px] flex-1 rounded-full bg-[#C6FF1A] px-4 font-bold text-[#0A1024]">Accept the call</button>}
          {onReplay && <button type="button" onClick={onReplay} className="min-h-[44px] flex-1 rounded-full bg-[#121A36] px-4 font-bold text-white ring-1 ring-white/20">Bowl it again</button>}
        </div>
      )}
    </section>
  );
}

export type { PlayedBall, Field };
