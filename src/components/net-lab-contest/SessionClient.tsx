'use client';

// The Net Lab flow, screen for screen from the design: home, new contest, set the field (or see it), camera setup, live with a card for
// each ball, the end screen, and profiles. With an opponent the session is saved through the API (the server makes each call itself);
// without one it runs on this device only and says so.

import { useCallback, useMemo, useState } from 'react';
import { BOUNDARY_RADIUS } from '@/lib/net-lab/contest/constants';
import { decide } from '@/lib/net-lab/contest/engine';
import { outcomeWord } from '@/lib/net-lab/contest/resim';
import { presetField, type FieldPreset } from '@/lib/net-lab/contest/presets';
import type { NetLabProfileData } from '@/lib/net-lab/contest/profile-types';
import { SCENARIOS, type Scenario } from '@/lib/net-lab/contest/scenarios';
import { points, sessionStats, winner, type PlayedBall } from '@/lib/net-lab/contest/session';
import type { BallCall, BallInput, Field, Format, Outcome } from '@/lib/net-lab/contest/types';
import { formatFor, type FormatKey } from '@/lib/net-lab/contest/view';
import { CameraSetup } from './CameraSetup';
import { DevPanel } from './DevPanel';
import { EndScreen } from './EndScreen';
import { HomeScreen } from './HomeScreen';
import { LiveScreen, ScoreStrip } from './LiveScreen';
import { NetLabShell, primary, type Tab } from './NetLabShell';
import { NewContestScreen, type Role } from './NewContestScreen';
import { ProfileScreen } from './ProfileScreen';
import { ResultCard, ResultEmpty, ResultLoading } from './ResultCard';
import { FieldReadonly, SetFieldScreen } from './SetFieldScreen';
import { WhatIfPanel } from './WhatIfPanel';

const CUSTOM_KEY = 'shiftup-net-lab-custom-field';
/** The custom field for this browser tab's session. Missing, broken or unavailable storage means no custom field. */
function readCustomField(): Field | null {
  try {
    const raw = typeof window === 'undefined' ? null : window.sessionStorage.getItem(CUSTOM_KEY);
    const f = raw ? (JSON.parse(raw) as Field) : null;
    return f && Array.isArray(f.fielders) && f.fielders.every((x) => typeof x.x === 'number' && typeof x.y === 'number' && typeof x.id === 'string') ? f : null;
  } catch { return null; }
}
function keepCustomField(f: Field): void {
  try { window.sessionStorage.setItem(CUSTOM_KEY, JSON.stringify(f)); } catch { /* storage is a convenience */ }
}

type Stage = 'setup' | 'field' | 'camera' | 'live' | 'done';
type Called = BallCall & { outcome: Outcome };

export function SessionClient({ opponentId = null, opponentName = null, showDev = false, profile = null, initial }: {
  opponentId?: string | null; opponentName?: string | null; showDev?: boolean; profile?: NetLabProfileData | null;
  /** For screenshots and tests: start part way through */
  initial?: { tab?: Tab; stage?: Stage; role?: Role; field?: Field; balls?: PlayedBall[]; total?: number; format?: Partial<Format>; formatKey?: FormatKey; pending?: Called | null; reading?: boolean; fps?: number | null };
}) {
  const [tab, setTab] = useState<Tab>(initial?.tab ?? (initial?.stage ? 'contest' : 'home'));
  const [stage, setStage] = useState<Stage>(initial?.stage ?? 'setup');
  const [role, setRole] = useState<Role>(initial?.role ?? 'bowler');
  const [total, setTotal] = useState<number>(initial?.total ?? 6);
  const [formatKey, setFormatKey] = useState<FormatKey>(initial?.formatKey ?? 't20');
  const [field, setField] = useState<Field>(initial?.field ?? presetField('balanced'));
  const [preset, setPreset] = useState<FieldPreset | null>('balanced');
  const [balls, setBalls] = useState<PlayedBall[]>(initial?.balls ?? []);
  const [pending, setPending] = useState<Called | null>(initial?.pending ?? null);
  const [format, setFormat] = useState<Partial<Format>>(initial?.format ?? {});
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [replays, setReplays] = useState(0);
  const [fps, setFps] = useState<number | null>(initial?.fps ?? null);
  const [lastInput, setLastInput] = useState<BallInput | undefined>();
  // What-if: every tracked ball's input by index, and the custom field, kept for the rest of this session (this device only, never saved to the account)
  const [inputs, setInputs] = useState<Record<number, BallInput>>({});
  const [custom, setCustom] = useState<Field | null>(() => readCustomField());
  const [hand, setHand] = useState<'RHB' | 'LHB'>('RHB');

  const rules = useMemo(() => ({ ...formatFor(formatKey), ...format }), [formatKey, format]);
  const boundary = rules.boundaryRadius ?? BOUNDARY_RADIUS;
  const stats = useMemo(() => sessionStats(balls, total), [balls, total]);
  const verdict = useMemo(() => winner(stats, total), [stats, total]);
  const earned = useMemo(() => points(stats, verdict), [stats, verdict]);
  const you = 'You', them = opponentName ?? 'Opponent';
  const names = role === 'bowler' ? { bowler: you, batter: them } : { bowler: them, batter: you };
  // Tracked balls that can be played again: the ones already counted, and the one on screen now
  const whatIf = useMemo(() => {
    const was = (i: number) => { const b = balls.find((x) => x.index === i); return b ? outcomeWord(b.call.outcome) : pending && i === balls.length ? outcomeWord(pending.outcome) : null; };
    return Object.entries(inputs).map(([k, input]) => ({ index: Number(k), input, was: was(Number(k)) })).filter((b) => b.index < balls.length || (pending && b.index === balls.length));
  }, [inputs, balls, pending]);
  const onFps = useCallback((f: number | null) => setFps(f), []);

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
      if (body.batterHand === 'LHB' || body.batterHand === 'RHB') setFormat((f) => ({ ...f, batterHand: body.batterHand }));
    }
    setStage('live');
  };

  const call = (input: BallInput, scenario?: Scenario) => {
    setError(null);
    const fmt = { ...rules, ...(scenario?.format ?? {}) };
    if (scenario?.format) setFormat((f) => ({ ...f, ...scenario.format }));
    const made = decide(input, scenario ? scenario.field : field, fmt);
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
  const onBall = (input: BallInput, scenario?: Scenario) => { setLastInput(input); setInputs((m) => ({ ...m, [balls.length]: input })); call(input, scenario); };
  const changeCustom = (f: Field) => { setCustom(f); keepCustomField(f); };
  const rematch = () => { setInputs({}); setBalls([]); setPending(null); setSessionId(null); setReplays(0); setStage('setup'); };

  const goTab = (t: Tab) => { setTab(t); if (t === 'contest' && stage === 'done') rematch(); };
  const inContest = tab === 'contest';
  const title = tab === 'home' ? 'Net Lab' : tab === 'profiles' ? 'Profiles' : stage === 'setup' ? 'New contest' : stage === 'field' ? (role === 'bowler' ? 'Set the field' : 'The field') : stage === 'camera' ? 'Camera setup' : stage === 'live' ? 'Live' : 'Contest over';
  const back = inContest && (stage === 'field' ? () => setStage('setup') : stage === 'camera' ? () => setStage('field') : stage === 'setup' ? () => setTab('home') : undefined);

  return (
    <NetLabShell tab={tab} onTab={goTab} title={title} onBack={back || undefined} wide={tab !== 'home' && !(inContest && stage === 'setup')}>
      {tab === 'home' && <HomeScreen data={profile} onStart={() => { setTab('contest'); setStage('setup'); }} />}
      {tab === 'profiles' && <ProfileScreen data={profile} />}
      {inContest && stage === 'setup' && (
        <NewContestScreen hasOpponent={!!opponentId} opponentName={opponentName} role={role} onRole={setRole} total={total} onTotal={setTotal} format={formatKey} onFormat={setFormatKey} onNext={() => setStage('field')} />
      )}
      {inContest && stage === 'field' && (role === 'bowler'
        ? <SetFieldScreen field={field} onChange={setField} boundary={boundary} preset={preset} onPreset={setPreset} onLock={() => setStage('camera')} error={error} />
        : <FieldReadonly field={field} boundary={boundary} bowlerName={names.bowler === 'You' ? 'Your' : names.bowler} onReady={() => setStage('camera')} />)}
      {inContest && stage === 'camera' && (
        <div className="space-y-3"><CameraSetup onFps={onFps} onStart={start} />{error && <p role="alert" className="text-sm text-[#F8509A]">{error}</p>}</div>
      )}
      {inContest && stage === 'live' && (
        <div className="space-y-4">
          {pending || initial?.reading ? (
            <>
              <div className="rounded-full bg-[#0F1730] ring-1 ring-white/10"><ScoreStrip stats={stats} balls={balls} total={total} /></div>
              {initial?.reading ? <ResultLoading fps={fps} number={balls.length + 1} />
                : pending && <ResultCard call={pending} field={field} boundary={boundary} format={rules} number={balls.length + 1}
                    onAccept={() => void commit(pending, lastInput)} onReplay={() => { setPending(null); setReplays((n) => n + 1); }} />}
            </>
          ) : (
            <>
              <LiveScreen stats={stats} balls={balls} total={total} detected={false} />
              <ResultEmpty number={stats.legalBalls + 1} />
            </>
          )}
          {pending && !pending.needsConfirmation && <button type="button" onClick={() => void commit(pending, lastInput)} className={primary}>Next ball</button>}
          {error && <p role="alert" className="text-sm text-[#F8509A]">{error}</p>}
          {whatIf.length > 0 && (
            <WhatIfPanel balls={whatIf} sessionField={field} custom={custom} onCustom={changeCustom} format={rules} boundary={boundary} hand={rules.batterHand ?? hand} onHand={setHand} />
          )}
          {showDev && !pending && <DevPanel onBall={onBall} onField={(s) => setField(s.field)} />}
        </div>
      )}
      {inContest && stage === 'done' && (
        <EndScreen stats={stats} verdict={verdict} points={earned} balls={balls} bowlerName={names.bowler} batterName={names.batter} boundary={boundary} youAre={role} onRematch={rematch} />
      )}
    </NetLabShell>
  );
}

export { SCENARIOS };
