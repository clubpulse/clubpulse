'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Goal, GraduationCap, Shield, Target, User, Users, type LucideIcon } from 'lucide-react';
import { saveDateOfBirth } from '@/lib/actions/date-of-birth';
import { ageOn } from '@/lib/community/age';
import { ConsentForm } from '@/components/safeguarding/UploadConsentGate';
import { ROLE_LABELS as UPLOADER_LABELS, type UploaderRole } from '@/lib/safeguarding/upload-consent';
import {
  BATTING_HANDS, BATTING_ORDERS, BOWLING_ARMS, BOWLING_TYPES, GOAL_SUGGESTIONS, KEEPER_CHOICES, MAX_GOALS, MAX_GOAL_LENGTH, OPTIONAL_STEPS,
  SETUP_ROLES, SETUP_ROLE_LABELS, UNIT_CHOICES, bowlsFrom, progressOf, stepsFor, type Choice, type SetupAnswers, type SetupRole, type StepId,
} from '@/lib/onboarding/setup';
import type { OnboardingState } from '@/lib/onboarding/server';

const INK = '#0A1024';
const PANEL = '#121A36';
const LIME = '#C6FF1A';
const CREAM = '#F0E2BE';
const HEADING = { fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800 } as const;

const TITLES: Record<StepId, string> = {
  role: 'Who is setting up?', bat_hand: 'How do you bat?', bat_order: 'Where do you bat?', bowl_arm: 'Which arm do you bowl?', bowl_type: 'What do you bowl?',
  keeper: 'Do you keep wicket?', goals: 'What are your goals?', club_units: 'Your club and units', consent: 'Before you upload', link_parent: 'Link a parent or guardian', done: "You're all set",
};
const ICONS: Record<StepId, LucideIcon> = {
  role: User, bat_hand: Target, bat_order: Target, bowl_arm: Target, bowl_type: Target, keeper: Shield, goals: Goal, club_units: GraduationCap, consent: Shield, link_parent: Users, done: Check,
};

/** One large tappable card. Radio semantics, 56 px tall at least. */
function Card({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" role="radio" aria-checked={selected} onClick={onClick} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 56, width: '100%', padding: '12px 16px', borderRadius: 16, textAlign: 'left', cursor: 'pointer', fontSize: 17, fontWeight: 600, color: '#FFFFFF', background: PANEL, border: `2px solid ${selected ? LIME : 'rgba(240,226,190,0.18)'}` }}>
      <span>{children}</span>
      {selected && <Check size={20} color={LIME} aria-hidden="true" />}
    </button>
  );
}

const inputStyle = { minHeight: 48, padding: '0 14px', borderRadius: 12, border: '1px solid rgba(240,226,190,0.3)', background: PANEL, color: '#FFFFFF', fontSize: 16, width: '100%' } as const;

export function OnboardingFlow({ initial, edit }: { initial: OnboardingState; edit: boolean }) {
  const [answers, setAnswers] = useState<SetupAnswers>(() => ({ ...initial.answers, role: initial.answers.role ?? (initial.roles.includes('player') ? 'player' : initial.roles[0]) }));
  const [junior, setJunior] = useState(initial.junior);
  const [hasDob, setHasDob] = useState(initial.hasDateOfBirth);
  const [name, setName] = useState(initial.fullName);
  const [dob, setDob] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [step, setStep] = useState<StepId>('role');
  const [goalText, setGoalText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const steps = useMemo(() => stepsFor(answers.role, { junior, bowls: bowlsFrom(answers) }), [answers, junior]);
  const index = steps.indexOf(step);
  const Icon = ICONS[step];
  const set = (patch: Partial<SetupAnswers>) => setAnswers((a) => ({ ...a, ...patch }));
  const go = useCallback((to: StepId) => { setError(null); setStep(to); window.scrollTo?.({ top: 0 }); }, []);
  const next = useCallback(() => { const i = steps.indexOf(step); go(steps[Math.min(steps.length - 1, i + 1)]); }, [steps, step, go]);
  const back = () => { if (index > 0) go(steps[index - 1]); else if (typeof history !== 'undefined') history.back(); };

  // Choose, then move on by itself
  const pick = (patch: Partial<SetupAnswers>, after?: (a: SetupAnswers) => StepId | null) => {
    const merged = { ...answers, ...patch };
    setAnswers(merged);
    const list = stepsFor(merged.role, { junior, bowls: bowlsFrom(merged) });
    const here = list.indexOf(step);
    go(after?.(merged) ?? list[Math.min(list.length - 1, here + 1)]);
  };

  // Step 1: name and date of birth are saved now, so adult or junior rules apply from here on
  async function continueRole() {
    if (!answers.role) { setError('Choose who is setting up.'); return; }
    setBusy(true); setError(null);
    try {
      const trimmed = name.trim();
      if (trimmed && trimmed !== initial.fullName) {
        const res = await fetch('/api/profile', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ full_name: trimmed }) });
        if (!res.ok) throw new Error('Could not save your name.');
      }
      if (!hasDob) {
        if (!dob) throw new Error('Add your date of birth. It is kept private.');
        const under13 = (ageOn(dob) ?? 99) < 13;
        const r = await saveDateOfBirth(dob, under13 ? guardianEmail : undefined);
        if (!r.success) throw new Error(r.error);
        setHasDob(true);
        const age = ageOn(dob);
        // A club junior mark wins over the date just saved, same as the server. An unreadable age stays junior.
        setJunior(initial.clubJunior || age === null || age < 18);
      }
      next();
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); }
    finally { setBusy(false); }
  }

  const finish = useCallback(async () => {
    setBusy(true); setError(null);
    try {
      const res = await fetch('/api/onboarding', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answers }) });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? 'Could not save your setup.');
      window.location.assign(edit ? '/profile' : '/dashboard');
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); setBusy(false); }
  }, [answers, edit]);

  const primary = (label: string, onClick: () => void, disabled = false) => (
    <button type="button" onClick={onClick} disabled={disabled || busy} style={{ minHeight: 52, width: '100%', borderRadius: 999, border: 0, fontWeight: 800, fontSize: 17, cursor: disabled || busy ? 'not-allowed' : 'pointer', background: disabled || busy ? 'rgba(240,226,190,0.18)' : LIME, color: disabled || busy ? 'rgba(240,226,190,0.6)' : INK }}>
      {busy ? 'Saving' : label}
    </button>
  );
  const skip = OPTIONAL_STEPS.includes(step) ? (
    <button type="button" onClick={next} style={{ minHeight: 44, background: 'transparent', border: 0, color: 'rgba(240,226,190,0.8)', cursor: 'pointer', fontSize: 15 }}>Skip for now</button>
  ) : null;

  const radios = <T extends string>(list: Choice<T>[], value: T | undefined, onPick: (v: T) => void) => (
    <div role="radiogroup" aria-label={TITLES[step]} style={{ display: 'grid', gap: 10 }}>
      {list.map((c) => <Card key={c.value} selected={value === c.value} onClick={() => onPick(c.value)}>{c.label}</Card>)}
    </div>
  );

  let body: ReactNode = null;
  if (step === 'role') {
    const under13 = dob ? (ageOn(dob) ?? 99) < 13 : false;
    body = (
      <>
        {radios(SETUP_ROLES.map((r) => ({ value: r, label: SETUP_ROLE_LABELS[r] })) as Choice<SetupRole>[], answers.role, (v) => set({ role: v }))}
        <RoleNotice role={answers.role} junior={junior} />
        <label style={{ display: 'grid', gap: 6, color: CREAM, fontSize: 14 }}>Your name
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={100} style={inputStyle} />
        </label>
        {!hasDob && (
          <>
            <label style={{ display: 'grid', gap: 6, color: CREAM, fontSize: 14 }}>Date of birth
              <input type="date" value={dob} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDob(e.target.value)} style={inputStyle} />
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.65)' }}>Under-18s have extra protections, so we need to know. It is kept private.</span>
            </label>
            {under13 && (
              <label style={{ display: 'grid', gap: 6, color: CREAM, fontSize: 14 }}>Parent or guardian email
                <input type="email" value={guardianEmail} onChange={(e) => setGuardianEmail(e.target.value)} style={inputStyle} />
              </label>
            )}
          </>
        )}
        {primary('Continue', continueRole, !answers.role || (!hasDob && !dob))}
      </>
    );
  } else if (step === 'bat_hand') body = radios(BATTING_HANDS, answers.battingHand, (v) => pick({ battingHand: v }));
  else if (step === 'bat_order') body = radios(BATTING_ORDERS, answers.battingOrder, (v) => pick({ battingOrder: v }));
  else if (step === 'bowl_arm') body = radios(BOWLING_ARMS, answers.bowlingArm, (v) => pick({ bowlingArm: v, ...(v === 'none' ? { bowlingType: 'none' as const } : {}) }));
  else if (step === 'bowl_type') body = radios(BOWLING_TYPES, answers.bowlingType === 'none' ? undefined : answers.bowlingType, (v) => pick({ bowlingType: v }));
  else if (step === 'keeper') body = radios(KEEPER_CHOICES, answers.keepsWicket === undefined ? undefined : answers.keepsWicket ? 'yes' : 'no', (v) => pick({ keepsWicket: v === 'yes' }));
  else if (step === 'goals') {
    const goals = answers.goals ?? [];
    const toggle = (g: string) => set({ goals: goals.includes(g) ? goals.filter((x) => x !== g) : goals.length < MAX_GOALS ? [...goals, g] : goals });
    const addCustom = () => { const g = goalText.trim().slice(0, MAX_GOAL_LENGTH); if (g && goals.length < MAX_GOALS && !goals.includes(g)) set({ goals: [...goals, g] }); setGoalText(''); };
    body = (
      <>
        <p style={{ margin: 0, color: 'rgba(255,255,255,0.7)', fontSize: 14 }}>Choose up to {MAX_GOALS}. {goals.length} chosen.</p>
        <div role="group" aria-label="Goals" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {[...GOAL_SUGGESTIONS, ...goals.filter((g) => !GOAL_SUGGESTIONS.includes(g))].map((g) => {
            const on = goals.includes(g);
            return <button key={g} type="button" aria-pressed={on} onClick={() => toggle(g)} style={{ minHeight: 44, padding: '0 16px', borderRadius: 999, fontWeight: 600, cursor: 'pointer', border: `1px solid ${on ? LIME : 'rgba(240,226,190,0.3)'}`, background: on ? LIME : 'transparent', color: on ? INK : '#FFFFFF' }}>{g}</button>;
          })}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input value={goalText} onChange={(e) => setGoalText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustom(); } }} placeholder="Add your own" maxLength={MAX_GOAL_LENGTH} aria-label="Add your own goal" style={inputStyle} />
          <button type="button" onClick={addCustom} style={{ minHeight: 48, padding: '0 18px', borderRadius: 12, border: `1px solid ${LIME}`, background: 'transparent', color: LIME, fontWeight: 700, cursor: 'pointer' }}>Add</button>
        </div>
        {primary('Continue', next)}
      </>
    );
  } else if (step === 'club_units') {
    body = (
      <>
        <label style={{ display: 'grid', gap: 6, color: CREAM, fontSize: 14 }}>Club or academy
          <input value={answers.clubOrAcademy ?? ''} onChange={(e) => set({ clubOrAcademy: e.target.value })} maxLength={120} style={inputStyle} />
        </label>
        <p style={{ margin: 0, color: CREAM, fontSize: 14 }}>Units</p>
        {radios(UNIT_CHOICES, answers.units ?? 'metric', (v) => set({ units: v }))}
        {primary('Continue', next)}
      </>
    );
  } else if (step === 'consent') body = <ConsentStep onDone={next} />;
  else if (step === 'link_parent') {
    body = (
      <>
        <p style={{ margin: 0, color: 'rgba(255,255,255,0.8)', fontSize: 16, lineHeight: 1.5 }}>Because you are under 18, a parent or guardian looks after uploads and messages for you. Ask them to link to your account from their own SHIFTUP account. You can carry on now.</p>
        {primary('Continue', next)}
      </>
    );
  } else if (step === 'done') {
    body = (
      <>
        <p style={{ margin: 0, color: 'rgba(255,255,255,0.8)', fontSize: 16, lineHeight: 1.5 }}>Your setup is saved. You can change it any time from Profile.</p>
        <RoleNotice role={answers.role} junior={junior} />
        {primary(edit ? 'Back to profile' : 'Go to home', finish)}
      </>
    );
  }

  return (
    <main style={{ minHeight: '100dvh', background: INK, color: '#FFFFFF', padding: '12px 16px 32px' }}>
      <div style={{ maxWidth: 520, margin: '0 auto', display: 'grid', gap: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button type="button" onClick={back} aria-label="Back" style={{ minWidth: 44, minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 0, color: CREAM, cursor: 'pointer' }}>
            <ArrowLeft size={22} aria-hidden="true" />
          </button>
          <div role="progressbar" aria-label="Setup progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progressOf(steps, step) * 100)} style={{ flex: 1, height: 4, borderRadius: 999, background: 'rgba(240,226,190,0.18)' }}>
            <div style={{ height: '100%', width: `${Math.max(4, Math.round(progressOf(steps, step) * 100))}%`, borderRadius: 999, background: LIME, transition: 'width 200ms ease' }} />
          </div>
        </div>
        <span aria-hidden="true" style={{ width: 52, height: 52, borderRadius: 16, background: PANEL, color: LIME, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon size={26} /></span>
        <h1 style={{ ...HEADING, margin: 0, fontSize: 30, lineHeight: 1.15, color: CREAM }}>{TITLES[step]}</h1>
        <div style={{ display: 'grid', gap: 14 }}>{body}</div>
        {error && <p role="alert" style={{ margin: 0, color: '#F8509A', fontSize: 14 }}>{error}</p>}
        {skip}
      </div>
    </main>
  );
}

const noteStyle = { margin: 0, color: 'rgba(255,255,255,0.8)', fontSize: 16, lineHeight: 1.5 } as const;

/** Where a coach or club official actually gets that role: join the club, then a club admin grants it. */
function RoleNotice({ role, junior }: { role: SetupRole | undefined; junior: boolean }) {
  if (role === 'coach') {
    return (
      <>
        <p style={noteStyle}>A club admin gives the coach role. Join your club with the code they gave you. They then set your club role to coach and approve you. Working with under-18s also needs a DBS check.</p>
        <Link href="/join" style={{ minHeight: 44, display: 'flex', alignItems: 'center', color: LIME, fontWeight: 700 }}>Join your club</Link>
      </>
    );
  }
  if (role === 'club_admin') return <p style={noteStyle}>A club admin gives the club official role. Ask your club to add you.</p>;
  if (role === 'parent' && junior) return <p style={noteStyle}>The parent or guardian role is added on an adult account, once a date of birth shows you are 18 or over.</p>;
  return null;
}

/** One-time safeguarding consent. An account that has already consented moves straight on. */
function ConsentStep({ onDone }: { onDone: () => void }) {
  const [info, setInfo] = useState<{ roles: UploaderRole[]; junior: boolean; consentId: string | null } | null>(null);
  const [role, setRole] = useState<UploaderRole | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    fetch('/api/upload-consent?surface=analyse').then(async (res) => (res.ok ? await res.json() : null)).then((data) => {
      if (!alive) return;
      if (!data) { setError('Please sign in again.'); return; }
      setInfo(data);
      if (data.roles.length === 1) setRole(data.roles[0]);
    }).catch(() => { if (alive) setError('Something went wrong.'); });
    return () => { alive = false; };
  }, []);

  async function submit(checkboxes: Record<string, true>) {
    if (!role) return;
    setBusy(true); setError(null);
    try {
      const res = await fetch('/api/upload-consent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role, surface: 'analyse', checkboxes }) });
      const json = (await res.json().catch(() => ({}))) as { consentId?: string; error?: string };
      if (!res.ok || !json.consentId) throw new Error(json.error ?? 'Could not record your consent.');
      onDone();
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); }
    finally { setBusy(false); }
  }

  const note = (text: string) => <p style={{ margin: 0, color: 'rgba(255,255,255,0.8)', fontSize: 16, lineHeight: 1.5 }}>{text}</p>;
  const cont = <button type="button" onClick={onDone} style={{ minHeight: 52, width: '100%', borderRadius: 999, border: 0, fontWeight: 800, fontSize: 17, cursor: 'pointer', background: LIME, color: INK }}>Continue</button>;
  if (!info) return error ? <p role="alert" style={{ margin: 0, color: '#F8509A' }}>{error}</p> : note('Loading');
  if (info.consentId) return <>{note('You have already confirmed this. You will not be asked again when you upload.')}{cont}</>;
  if (info.roles.length === 0) return <>{note('Uploads open once your account has a player, coach, parent or club role. You can carry on now.')}{cont}</>;
  return (
    <>
      {note('Asked once for your account, not every time you upload.')}
      {info.roles.length > 1 && (
        <div role="radiogroup" aria-label="I am uploading as" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {info.roles.map((r) => <button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => setRole(r)} style={{ minHeight: 44, padding: '0 16px', borderRadius: 999, fontWeight: 700, cursor: 'pointer', border: `1px solid ${role === r ? LIME : 'rgba(240,226,190,0.3)'}`, background: role === r ? LIME : 'transparent', color: role === r ? INK : '#FFFFFF' }}>{UPLOADER_LABELS[r]}</button>)}
        </div>
      )}
      {role ? <ConsentForm key={role} role={role} busy={busy} error={error} onSubmit={submit} /> : <p style={{ margin: 0, color: 'rgba(255,255,255,0.7)', fontSize: 14 }}>Choose who is uploading to continue.</p>}
      <button type="button" onClick={onDone} style={{ minHeight: 44, background: 'transparent', border: 0, color: 'rgba(240,226,190,0.8)', cursor: 'pointer', fontSize: 14 }}>Not now</button>
    </>
  );
}
