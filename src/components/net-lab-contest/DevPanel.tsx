'use client';

// Flag-only manual entry: pick a worked example (or paste a ball story) so the whole flow can be tried with no tracker.
// The call is still made by the outcome engine from these inputs. Nothing here makes up a result.

import { useState } from 'react';
import { parseBallStory } from '@/lib/net-lab/contest/ballstory';
import { SCENARIOS, type Scenario } from '@/lib/net-lab/contest/scenarios';
import type { BallMotion } from '@/lib/net-lab/contest/bodyspec';
import type { BallInput } from '@/lib/net-lab/contest/types';

export function DevPanel({ onBall, onField }: { onBall: (input: BallInput, scenario?: Scenario, motion?: BallMotion) => void; onField?: (s: Scenario) => void }) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const paste = () => {
    try {
      const parsed = parseBallStory(JSON.parse(text));
      if (!parsed) { setError('That is not a ball story.'); return; }
      setError(null); onBall(parsed.input, undefined, parsed.motion);
    } catch { setError('That is not valid JSON.'); }
  };
  return (
    <details className="rounded-2xl bg-[#0F1730] p-4 text-white ring-1 ring-white/10" open>
      <summary className="cursor-pointer text-sm font-bold text-[#C6FF1A]">Dev: manual ball entry</summary>
      <p className="mt-2 text-xs text-[#8A93B2]">Worked examples. The engine makes the call from the inputs, against the field above.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {SCENARIOS.map((s) => (
          <button key={s.id} type="button" onClick={() => { onField?.(s); onBall(s.input, s); }}
            className="min-h-[40px] rounded-full bg-[#121A36] px-3 text-xs font-semibold ring-1 ring-white/15 hover:bg-[#1B2547]">{s.label}</button>
        ))}
      </div>
      <label className="mt-4 block text-xs text-[#8A93B2]">Or paste a ball story (JSON from the tracker)
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} className="mt-1 w-full rounded-lg bg-[#0A1024] p-2 font-mono text-xs text-white ring-1 ring-white/15" />
      </label>
      <div className="mt-2 flex items-center gap-3">
        <button type="button" onClick={paste} className="min-h-[40px] rounded-full bg-[#C6FF1A] px-4 text-sm font-bold text-[#0A1024]">Call it</button>
        {error && <span role="alert" className="text-xs text-[#F8509A]">{error}</span>}
      </div>
    </details>
  );
}
