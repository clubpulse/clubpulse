'use client';

// "Play this ball against a new field": pick any tracked ball of this session, move the fielders, and the same outcome engine
// re-runs it at once. Shows the simulated runs, who stopped or caught it, and the 3D ground with the new field. Nothing is saved to the account.

import { useMemo, useState } from 'react';
import { BOUNDARY_RADIUS } from '@/lib/net-lab/contest/constants';
import { resimLine, resimulate } from '@/lib/net-lab/contest/resim';
import type { BallInput, Field, Format } from '@/lib/net-lab/contest/types';
import { shotPoints } from '@/lib/net-lab/contest/view';
import { FieldEditor } from './FieldEditor';
import { Ground3D } from './Ground3D';
import { card, eyebrow } from './NetLabShell';

export type WhatIfBall = { index: number; input: BallInput; /** What the contest called against the session field */ was: string | null };

const wicketWord = (w: string) => w === 'Wicket';
const colourOf = (word: string) => (wicketWord(word) ? '#D0112B' : word === '6' || word === '4' ? '#F8509A' : word === 'Dot' ? '#F0E2BE' : '#C6FF1A');

export function WhatIfPanel({ balls, sessionField, custom, onCustom, format, boundary = BOUNDARY_RADIUS, hand, onHand, selected }: {
  balls: WhatIfBall[]; sessionField: Field; custom: Field | null; onCustom: (f: Field) => void; format: Partial<Format>; boundary?: number;
  hand: 'RHB' | 'LHB'; onHand: (h: 'RHB' | 'LHB') => void; /** Ball to open on; defaults to the latest */ selected?: number;
}) {
  const [at, setAt] = useState<number | null>(selected ?? null);
  const field = custom ?? sessionField;
  const current = balls.find((b) => b.index === at) ?? balls[balls.length - 1];
  const result = useMemo(() => (current ? resimulate(current.input, field, { ...format, batterHand: hand }) : null), [current, field, format, hand]);
  if (!current) return null;
  const pts = result ? shotPoints(result.call) : [];

  return (
    <section className={`${card} space-y-4`} aria-label="Play this ball against a new field" data-whatif>
      <div>
        <h2 className="text-xl font-extrabold text-[#F0E2BE]" style={{ fontFamily: 'var(--font-syne, inherit)' }}>Play this ball against a new field</h2>
        <p className="mt-1 text-sm text-[#8A93B2]">Move the fielders and the shot is played again. Nothing is saved.</p>
      </div>

      {balls.length > 1 && (
        <div role="radiogroup" aria-label="Choose a ball" className="flex flex-wrap gap-2">
          {balls.map((b) => (
            <button key={b.index} type="button" role="radio" aria-checked={b.index === current.index} onClick={() => setAt(b.index)}
              className={`min-h-[44px] min-w-[44px] rounded-full px-3 text-sm font-bold ${b.index === current.index ? 'bg-[#C6FF1A] text-[#0A1024]' : 'bg-[#121A36] text-white ring-1 ring-white/15'}`}>
              Ball {b.index + 1}
            </button>
          ))}
        </div>
      )}

      <div className="space-y-4 lg:grid lg:grid-cols-2 lg:gap-6 lg:space-y-0">
        <FieldEditor field={field} onChange={onCustom} baseline={sessionField} hand={hand} onHand={onHand} boundary={boundary} />
        <div className="space-y-3">
          {result ? (
            <div aria-live="polite" data-whatif-result={result.word} className="rounded-2xl bg-[#121A36] p-4 ring-1 ring-white/10">
              <p className={eyebrow}>Simulated result</p>
              <p className="mt-1 text-5xl font-extrabold leading-none" style={{ fontFamily: 'var(--font-syne, inherit)', color: colourOf(result.word) }}>{result.word}</p>
              <p className="mt-2 text-sm text-[#E7EBF8]">{resimLine(result)}</p>
              {current.was && current.was !== result.word && <p className="mt-1 text-sm text-[#F0E2BE]">On the session field this was {current.was}.</p>}
              {current.was && current.was === result.word && <p className="mt-1 text-sm text-[#8A93B2]">Same as the session field.</p>}
            </div>
          ) : (
            <p role="status" className="rounded-2xl bg-[#121A36] p-4 text-sm text-[#8A93B2]">This ball could not be called, so there is nothing to replay.</p>
          )}
          <Ground3D label="The shot against your field" field={field} boundary={boundary} hand={hand} single labels
            shots={result && pts.length ? [{ points: pts, runs: result.call.totalRuns, outcome: result.call.outcome }] : []} />
        </div>
      </div>
    </section>
  );
}

