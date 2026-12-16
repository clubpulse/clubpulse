'use client';

// The session flow: choose your role and the number of balls, the bowler sets the field, then ball by ball (a calm card for
// each), then the end card. With an opponent the session is saved through the API (the server makes each call itself);
// without one it runs on this device only and says so.

import { useMemo, useState } from 'react';
import { BOUNDARY_RADIUS } from '@/lib/net-lab/contest/constants';
import { LOCAL_NOTE } from '@/lib/net-lab/contest/copy';
import { decide } from '@/lib/net-lab/contest/engine';
import { presetField, type FieldPreset } from '@/lib/net-lab/contest/presets';
import { SCENARIOS, type Scenario } from '@/lib/net-lab/contest/scenarios';
import { points, sessionStats, SESSION_BALLS, winner, type PlayedBall } from '@/lib/net-lab/contest/session';
import type { BallCall, BallInput, Field, Format, Outcome } from '@/lib/net-lab/contest/types';
import { BallCard } from './BallCard';
import { DevPanel } from './DevPanel';
import { EndCard } from './EndCard';
import { FieldSetter } from './FieldSetter';
import { BallIcon, BatIcon, FieldIcon } from './Icons';
import { Scoreboard } from './Scoreboard';

type Stage = 'setup' | 'field' | 'live' | 'done';
type Role = 'bowler' | 'batter';
type Called = BallCall & { outcome: Outcome };

export function SessionClient({ opponentId = null, showDev = false, initial }: {
  opponentId?: string | null; showDev?: boolean;
  /** For screenshots and tests: start part way through */
  initial?: { stage?: Stage; role?: Role; field?: Field; balls?: PlayedBall[]; total?: number; format?: Partial<Format> };
}) {
  const [stage, setStage] = useState<Stage>(initial?.stage ?? 'setup');
  const [role, setRole] = useState<Role>(initial?.role ?? 'bowler');
  const [total, setTotal] = useState<number>(initial?.total ?? 6);
  const [field, setField] = useState<Field>(initial?.field ?? presetField('balanced'));
  const [preset, setPreset] = useState<FieldPreset | null>('balanced');
  const [balls, setBalls] = useState<PlayedBall[]>(initial?.balls ?? []);
  const [pending, setPending] = useState<Called | null>(null);
  const [format, setFormat] = useState<Partial<Format>>(initial?.format ?? {});
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [replays, setReplays] = useState(0);

  const boundary = format.boundaryRadius ?? BOUNDARY_RADIUS;
  const stats = useMemo(() => sessionStats(balls, total), [balls, total]);
  const verdict = useMemo(() => winner(stats, total), [stats, total]);
  const earned = useMemo(() => points(stats, verdict), [stats, verdict]);
  const you = 'You', them = 'Opponent';
  const names = role === 'bowler' ? { bowler: you, batter: them } : { bowler: them, batter: you };

  const start = async () => {
    setError(null);
    if (opponentId) {
      const res = await fetch('/api/net-lab/contest/sessions', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ opponentId, role, totalBalls: total, field: { preset, fielders: field.fielders, boundaryM: boundary } }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) { setError(body.error ?? 'Could not start the session.'); return; }
      setSessionId(body.id);
    }
    setStage('live');
  };

  const call = async (input: BallInput, scenario?: Scenario) => {
    setError(null);
    const fmt = { ...format, ...(scenario?.format ?? {}) };
    if (scenario?.format) setFormat(fmt);
    const f = scenario ? scenario.field : field;
    const made = decide(input, f, fmt);
    if (made.outcome == null) { setError(made.reason); setPending(null); return; }
    setPending(made as Called);
  };

  const commit = async (made: Called, input?: BallInput) => {
    const index = balls.length;
    if (sessionId && input) {
      const res = await fetch(`/api/net-lab/contest/sessions/${sessionId}/balls`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ballIndex: index, story: input, source: showDev ? 'manual' : 'tracker', accepted: true, replays }),
      });
      if (!res.ok) { const b = await res.json().catch(() => ({})); setError(b.error ?? 'Could not save the ball.'); return; }
    }
    const next = [...balls, { index, call: made }];
    setBalls(next); setPending(null); setReplays(0);
    if (sessionStats(next, total).done) {
      if (sessionId) await fetch(`/api/net-lab/contest/sessions/${sessionId}/finish`, { method: 'POST' }).catch(() => null);
      setStage('done');
    }
  };

  const [lastInput, setLastInput] = useState<BallInput | undefined>();
  const onBall = (input: BallInput, scenario?: Scenario) => { setLastInput(input); void call(input, scenario); };

  const header = (
    <header className="flex items-center gap-3 text-white">
      <span className="text-[#C6FF1A]"><BallIcon size={30} /></span>
      <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'var(--font-syne, inherit)' }}>Net Lab contest</h1>
    </header>
  );

  if (stage === 'setup') {
    return (
      <div className="mx-auto max-w-xl space-y-5 p-4">
        {header}
        <fieldset className="space-y-2"><legend className="mb-1 text-sm text-[#8A93B2]">You are the</legend>
          <div role="radiogroup" className="grid grid-cols-2 gap-3">
            {(['bowler', 'batter'] as const).map((r) => (
              <button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => setRole(r)}
                className={`flex min-h-[64px] items-center justify-center gap-3 rounded-2xl text-lg font-bold transition-colors duration-150 ${role === r ? 'bg-[#C6FF1A] text-[#0A1024]' : 'bg-[#121A36] text-white'}`}>
                {r === 'bowler' ? <BallIcon /> : <BatIcon />}{r === 'bowler' ? 'Bowler' : 'Batter'}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2"><legend className="mb-1 text-sm text-[#8A93B2]">Balls</legend>
          <div role="radiogroup" className="flex gap-3">
            {SESSION_BALLS.map((n) => (
              <button key={n} type="button" role="radio" aria-checked={total === n} onClick={() => setTotal(n)}
                className={`min-h-[48px] flex-1 rounded-full font-bold ${total === n ? 'bg-[#C6FF1A] text-[#0A1024]' : 'bg-[#121A36] text-white'}`}>{n}</button>
            ))}
          </div>
        </fieldset>
        {!opponentId && <p className="text-sm text-[#F0E2BE]">{LOCAL_NOTE}</p>}
        <button type="button" onClick={() => setStage('field')} className="min-h-[52px] w-full rounded-full bg-[#C6FF1A] text-lg font-bold text-[#0A1024]">Set the field</button>
      </div>
    );
  }

  if (stage === 'field') {
    return (
      <div className="mx-auto max-w-xl space-y-4 p-4">
        {header}
        <p className="flex items-center gap-2 text-white"><FieldIcon size={22} /> {role === 'bowler' ? 'Set your field.' : 'The bowler sets the field. You can see it here.'}</p>
        <FieldSetter field={field} onChange={setField} boundary={boundary} preset={preset} onPreset={setPreset} />
        {error && <p role="alert" className="text-sm text-[#F8509A]">{error}</p>}
        <button type="button" onClick={start} className="min-h-[52px] w-full rounded-full bg-[#C6FF1A] text-lg font-bold text-[#0A1024]">Start, {total} balls</button>
      </div>
    );
  }

  if (stage === 'done') {
    return (
      <div className="mx-auto max-w-xl space-y-4 p-4">
        {header}
        <Scoreboard balls={balls} stats={stats} total={total} />
        <EndCard stats={stats} verdict={verdict} points={earned} balls={balls} bowlerName={names.bowler} batterName={names.batter} boundary={boundary} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4 p-4">
      {header}
      <Scoreboard balls={balls} stats={stats} total={total} />
      {pending ? (
        <BallCard call={pending} field={field} boundary={boundary} number={balls.length + 1}
          onAccept={() => void commit(pending, lastInput)} onReplay={() => { setPending(null); setReplays((n) => n + 1); }} />
      ) : (
        <p className="rounded-2xl bg-[#0F1730] p-4 text-[#E7EBF8] ring-1 ring-white/10">Ball {stats.legalBalls + 1} of {total}. Bowl when you are ready.</p>
      )}
      {pending && !pending.needsConfirmation && (
        <button type="button" onClick={() => void commit(pending, lastInput)} className="min-h-[52px] w-full rounded-full bg-[#C6FF1A] text-lg font-bold text-[#0A1024]">Next ball</button>
      )}
      {error && <p role="alert" className="text-sm text-[#F8509A]">{error}</p>}
      {showDev && !pending && <DevPanel onBall={onBall} onField={(s) => setField(s.field)} />}
    </div>
  );
}

export { SCENARIOS };
