'use client';

import { useState, useTransition, type ReactNode } from 'react';
import { BATTING_STYLE_LABELS, BOWLING_STYLE_LABELS, PRIMARY_ROLE_LABELS } from '@/lib/types/cricket-cv';

export const cardStyle = { background: '#111936', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, padding: 20 } as const;
/** A status or selection card: the blue rule marks what needs attention or is selected, never every card. */
export const statusCardStyle = { ...cardStyle, borderLeft: '3px solid #60A5FA' } as const;
const btn = { background: '#C6FF1A', color: '#0A1024', border: 0, borderRadius: 8, padding: '8px 14px', minHeight: 44, fontWeight: 600, cursor: 'pointer' } as const;
const ghost = { ...btn, background: 'transparent', color: 'inherit', border: '1px solid rgba(255,255,255,0.25)' } as const;

type R = { success: boolean; error?: string; message?: string };

/** One button that runs a server action and shows its answer in words. */
export function ActionButton({ label, run, quiet, confirm, icon }: { label: string; run: () => Promise<R>; quiet?: boolean; confirm?: string; icon?: ReactNode }) {
  const [pending, start] = useTransition();
  const [note, setNote] = useState<string | null>(null);
  return (
    <span>
      <button type="button" style={quiet ? ghost : btn} disabled={pending} onClick={() => {
        if (confirm && !window.confirm(confirm)) return;
        start(async () => { const r = await run(); setNote(r.success ? (r.message ?? null) : (r.error ?? 'Something went wrong.')); });
      }}>{icon && !pending ? <span style={{ marginRight: 6, display: 'inline-flex', verticalAlign: 'middle' }}>{icon}</span> : null}{pending ? 'One moment…' : label}</button>
      {note && <span role="status" style={{ marginLeft: 10, fontSize: 13, opacity: 0.8 }}>{note}</span>}
    </span>
  );
}

export function ReportButton({ run }: { run: (reason: string) => Promise<R> }) {
  return <ActionButton label="Report a concern" quiet run={() => { const reason = window.prompt('What is the concern? A few words is fine. If a child is in immediate danger, stop and call 999.') ?? ''; return reason ? run(reason) : Promise.resolve({ success: false, error: 'Cancelled.' }); }} />;
}

export function ClosedNotice({ children }: { children?: ReactNode }) {
  return (
    <div style={statusCardStyle}>
      <h2 style={{ marginTop: 0 }}>The Community is not open yet</h2>
      <p>We are finishing the safeguarding checks before people can connect across clubs. {children}</p>
    </div>
  );
}

export const LOOKING_OPTIONS = [
  { key: 'net_partner', label: 'A net partner' },
  { key: 'club', label: 'A club' },
  { key: 'coach', label: 'A coach' },
  { key: 'teammates', label: 'Teammates' },
] as const;

export const STANDARD_OPTIONS = [
  { key: 'social', label: 'Social' }, { key: 'club', label: 'Club' }, { key: 'league', label: 'League' }, { key: 'county', label: 'County' },
] as const;
export const AVAILABILITY_OPTIONS = [{ key: 'weekday_evenings', label: 'Weekday evenings' }, { key: 'weekends', label: 'Weekends' }] as const;

type ProfileValues = { headline: string; about: string; openToClub: boolean; lookingFor: string[]; standard: string; availability: string[]; primaryRole?: string; battingStyle?: string; bowlingStyle?: string; clubsPlayedFor?: string };

/** The Player Card editor. Headline, about, clubs played for and the rest are checked together when you save. */
export function ProfileForm({ initial, onSave }: { initial: ProfileValues; onSave: (v: ProfileValues) => Promise<R> }) {
  const [v, setV] = useState(initial);
  const [pending, start] = useTransition();
  const [note, setNote] = useState<string | null>(null);
  const field = { width: '100%', padding: 10, borderRadius: 10, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.06)', color: 'inherit', marginBottom: 12 } as const;
  return (
    <form onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await onSave(v); setNote(r.success ? (r.message ?? 'Saved.') : (r.error ?? 'Could not save.')); }); }}>
      <label>Headline<input style={field} maxLength={80} value={v.headline} onChange={(e) => setV({ ...v, headline: e.target.value })} /></label>
      <label>About you<textarea style={{ ...field, minHeight: 90 }} maxLength={400} value={v.about} onChange={(e) => setV({ ...v, about: e.target.value })} /></label>
      <label style={{ display: 'block', marginBottom: 12 }}>Role
        <select value={v.primaryRole ?? ''} onChange={(e) => setV({ ...v, primaryRole: e.target.value })} style={{ marginLeft: 8, padding: 6, borderRadius: 8, background: 'rgba(255,255,255,0.06)', color: 'inherit', border: '1px solid rgba(255,255,255,0.2)' }}>
          <option value="">Not saying</option>
          {Object.entries(PRIMARY_ROLE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </label>
      <label style={{ display: 'block', marginBottom: 12 }}>Batting
        <select value={v.battingStyle ?? ''} onChange={(e) => setV({ ...v, battingStyle: e.target.value })} style={{ marginLeft: 8, padding: 6, borderRadius: 8, background: 'rgba(255,255,255,0.06)', color: 'inherit', border: '1px solid rgba(255,255,255,0.2)' }}>
          <option value="">Not saying</option>
          {Object.entries(BATTING_STYLE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </label>
      <label style={{ display: 'block', marginBottom: 12 }}>Bowling
        <select value={v.bowlingStyle ?? ''} onChange={(e) => setV({ ...v, bowlingStyle: e.target.value })} style={{ marginLeft: 8, padding: 6, borderRadius: 8, background: 'rgba(255,255,255,0.06)', color: 'inherit', border: '1px solid rgba(255,255,255,0.2)' }}>
          <option value="">Not saying</option>
          {Object.entries(BOWLING_STYLE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </label>
      <label>Clubs played for<input style={field} maxLength={200} value={v.clubsPlayedFor ?? ''} onChange={(e) => setV({ ...v, clubsPlayedFor: e.target.value })} /></label>
      <fieldset style={{ border: 0, padding: 0, margin: '0 0 12px' }}>
        <legend style={{ marginBottom: 6 }}>I am looking for</legend>
        {LOOKING_OPTIONS.map((o) => (
          <label key={o.key} style={{ display: 'inline-block', marginRight: 16 }}>
            <input type="checkbox" checked={v.lookingFor.includes(o.key)} onChange={(e) => setV({ ...v, lookingFor: e.target.checked ? [...v.lookingFor, o.key] : v.lookingFor.filter((k) => k !== o.key) })} /> {o.label}
          </label>
        ))}
      </fieldset>
      <label style={{ display: 'block', marginBottom: 12 }}>Standard
        <select value={v.standard} onChange={(e) => setV({ ...v, standard: e.target.value })} style={{ marginLeft: 8, padding: 6, borderRadius: 8, background: 'rgba(255,255,255,0.06)', color: 'inherit', border: '1px solid rgba(255,255,255,0.2)' }}>
          <option value="">Not saying</option>
          {STANDARD_OPTIONS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
        </select>
      </label>
      <fieldset style={{ border: 0, padding: 0, margin: '0 0 12px' }}>
        <legend style={{ marginBottom: 6 }}>When I can play</legend>
        {AVAILABILITY_OPTIONS.map((o) => (
          <label key={o.key} style={{ display: 'inline-block', marginRight: 16 }}>
            <input type="checkbox" checked={v.availability.includes(o.key)} onChange={(e) => setV({ ...v, availability: e.target.checked ? [...v.availability, o.key] : v.availability.filter((k) => k !== o.key) })} /> {o.label}
          </label>
        ))}
      </fieldset>
      <label style={{ display: 'block', marginBottom: 12 }}><input type="checkbox" checked={v.openToClub} onChange={(e) => setV({ ...v, openToClub: e.target.checked })} /> Open to a new club</label>
      <button type="submit" style={btn} disabled={pending}>{pending ? 'Saving…' : 'Save Player Card'}</button>
      {note && <p role="status">{note}</p>}
    </form>
  );
}
