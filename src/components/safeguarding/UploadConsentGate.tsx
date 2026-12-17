'use client';

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  CONSENT_BOXES, CONSENT_HEADER, ROLE_LABELS, missingBoxes, type UploadSurface, type UploaderRole,
} from '@/lib/safeguarding/upload-consent';

const INK = '#0A1024';
const LIME = '#C6FF1A';
const CREAM = '#F0E2BE';

/** True only when every box for this role has been ticked by the person. Nothing is ticked to begin with. */
export const canContinue = (role: UploaderRole, ticked: Record<string, boolean>): boolean => missingBoxes(role, ticked).length === 0;

/** The tick boxes and the Continue button for one role. Every box starts empty and there is no select-all. */
export function ConsentForm({ role, busy = false, error, onSubmit }: {
  role: UploaderRole; busy?: boolean; error?: string | null; onSubmit: (ticked: Record<string, true>) => void;
}) {
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const base = useId();
  const ready = canContinue(role, ticked);
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (ready && !busy) onSubmit(Object.fromEntries(CONSENT_BOXES[role].map((b) => [b.key, true as const]))); }}
      style={{ display: 'grid', gap: 12 }}
    >
      {CONSENT_BOXES[role].map((box) => {
        const id = `${base}-${box.key}`;
        return (
          <label key={box.key} htmlFor={id} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', minHeight: 44, padding: '10px 12px', borderRadius: 12, border: `1px solid ${ticked[box.key] ? LIME : 'rgba(240,226,190,0.25)'}`, background: 'rgba(255,255,255,0.04)', cursor: 'pointer', color: '#FFFFFF', fontSize: 15, lineHeight: 1.45 }}>
            <input id={id} type="checkbox" checked={ticked[box.key] === true} onChange={(e) => setTicked((t) => ({ ...t, [box.key]: e.target.checked }))} style={{ width: 22, height: 22, marginTop: 1, accentColor: LIME, flex: '0 0 auto' }} />
            {box.key === 'policies' ? (
              <span>
                I agree to SHIFTUP&apos;s <Link href="/safeguarding" target="_blank" style={{ color: LIME, textDecoration: 'underline' }}>Safeguarding Policy</Link> and <Link href="/privacy" target="_blank" style={{ color: LIME, textDecoration: 'underline' }}>Privacy Policy</Link>.
              </span>
            ) : <span>{box.label}</span>}
          </label>
        );
      })}
      {error && <p role="alert" style={{ margin: 0, color: '#F8509A', fontSize: 14 }}>{error}</p>}
      <button type="submit" disabled={!ready || busy} style={{ minHeight: 48, borderRadius: 999, border: 0, fontWeight: 800, fontSize: 16, cursor: ready && !busy ? 'pointer' : 'not-allowed', background: ready ? LIME : 'rgba(240,226,190,0.18)', color: ready ? INK : 'rgba(240,226,190,0.6)' }}>
        {busy ? 'Saving' : 'Continue to upload'}
      </button>
    </form>
  );
}

type Info = { roles: UploaderRole[]; junior: boolean; consentId: string | null; expiresAt: string | null };
type Granted = (consentId: string, expiresAt: string | null) => void;
/** A consent does not expire; it holds until CONSENT_VERSION changes. */
const NO_EXPIRY = Number.MAX_SAFE_INTEGER;

/**
 * The pre-upload safeguarding gate. Opens on top of the page; nothing can be uploaded until the person has
 * ticked every box for their role and the server has recorded it. One consent covers the account on every
 * upload surface, so a person is asked once, not once an hour and not once per screen.
 */
export function UploadConsentGate({ surface, open, onClose, onConsented }: {
  surface: UploadSurface; open: boolean; onClose: () => void; onConsented: Granted;
}) {
  const [info, setInfo] = useState<Info | null>(null);
  const [role, setRole] = useState<UploaderRole | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    fetch(`/api/upload-consent?surface=${surface}`)
      .then(async (res) => { if (!res.ok) throw new Error('Please sign in again.'); return (await res.json()) as Info; })
      .then((data) => {
        if (!alive) return;
        setError(null);
        if (data.consentId) { onConsented(data.consentId, data.expiresAt); return; }
        setInfo(data);
        setRole((r) => r ?? (data.roles.length === 1 ? data.roles[0] : null));
      })
      .catch((e: unknown) => { if (alive) setError(e instanceof Error ? e.message : 'Something went wrong.'); });
    return () => { alive = false; };
  }, [open, surface, onConsented]);

  const submit = useCallback(async (checkboxes: Record<string, true>) => {
    if (!role) return;
    setBusy(true); setError(null);
    try {
      const res = await fetch('/api/upload-consent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role, surface, checkboxes }) });
      const json = (await res.json().catch(() => ({}))) as { consentId?: string; expiresAt?: string; error?: string };
      if (!res.ok || !json.consentId) throw new Error(json.error ?? 'Could not record your consent.');
      onConsented(json.consentId, json.expiresAt ?? null);
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); }
    finally { setBusy(false); }
  }, [role, surface, onConsented]);

  if (!open) return null;
  const titleId = 'upload-consent-title';
  return (
    <div role="presentation" onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 80, background: 'rgba(5,8,20,0.8)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: 12, overflowY: 'auto' }}>
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 560, margin: 'auto', background: INK, border: `1px solid rgba(240,226,190,0.25)`, borderRadius: 20, padding: 20, display: 'grid', gap: 14, color: '#FFFFFF' }}>
        <div>
          <h2 id={titleId} style={{ margin: 0, fontSize: 24, color: CREAM }}>Before you upload</h2>
          <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.75)', fontSize: 15, lineHeight: 1.5 }}>
            A few quick confirmations keep every player safe. <Link href="/safeguarding/upload-consent" target="_blank" style={{ color: LIME, textDecoration: 'underline' }}>Why we ask</Link>
          </p>
        </div>
        {info?.junior ? (
          <p style={{ margin: 0, color: CREAM, fontSize: 15, lineHeight: 1.5 }}>Please ask your parent or guardian to upload this clip for you. They can do it from their own SHIFTUP account.</p>
        ) : info && info.roles.length === 0 ? (
          <p style={{ margin: 0, color: CREAM, fontSize: 15 }}>Your account needs a player, coach, parent or club role before you can upload.</p>
        ) : info ? (
          <>
            {info.roles.length > 1 && (
              <div role="radiogroup" aria-label="I am uploading as" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {info.roles.map((r) => (
                  <button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => setRole(r)} style={{ minHeight: 44, padding: '0 16px', borderRadius: 999, fontWeight: 700, cursor: 'pointer', border: `1px solid ${role === r ? LIME : 'rgba(240,226,190,0.3)'}`, background: role === r ? LIME : 'transparent', color: role === r ? INK : '#FFFFFF' }}>{ROLE_LABELS[r]}</button>
                ))}
              </div>
            )}
            {role ? <ConsentForm key={role} role={role} busy={busy} error={error} onSubmit={submit} /> : <p style={{ margin: 0, color: 'rgba(255,255,255,0.7)', fontSize: 14 }}>Choose who is uploading to continue.</p>}
          </>
        ) : error ? (
          <p role="alert" style={{ margin: 0, color: '#F8509A', fontSize: 14 }}>{error}</p>
        ) : (
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.7)', fontSize: 14 }}>Loading</p>
        )}
        <button type="button" onClick={onClose} style={{ minHeight: 44, background: 'transparent', border: 0, color: 'rgba(240,226,190,0.8)', cursor: 'pointer', fontSize: 14 }}>Not now</button>
      </div>
    </div>
  );
}

/**
 * For an upload screen. `run(action)` does the action straight away when a consent is held, and otherwise
 * opens the gate and does it once the person has confirmed. `getHeaders()` goes on every upload and analysis
 * request. `gate` is the element to render once on the screen.
 */
export function useUploadConsent(surface: UploadSurface): {
  consentId: string | null; ready: boolean; getHeaders: () => Record<string, string>; run: (action: () => void) => void; gate: ReactNode;
} {
  const [grant, setGrant] = useState<{ id: string; until: number } | null>(null);
  const [open, setOpen] = useState(false);
  const pending = useRef<(() => void) | null>(null);
  // Read through a ref so an action that was waiting for the gate sees the consent made a moment ago
  const grantRef = useRef<{ id: string; until: number } | null>(null);
  const current = () => (grantRef.current && grantRef.current.until > Date.now() ? grantRef.current : null);
  // Ask the server quietly on mount, so a returning person who has already consented never sees the modal
  // and Upload goes straight to the picker.
  useEffect(() => {
    let alive = true;
    fetch(`/api/upload-consent?surface=${surface}`)
      .then(async (res) => (res.ok ? ((await res.json()) as Info) : null))
      .then((data) => {
        if (!alive || !data?.consentId || grantRef.current) return;
        const next = { id: data.consentId, until: NO_EXPIRY };
        grantRef.current = next;
        setGrant(next);
      })
      .catch(() => { /* not signed in yet, or offline: the gate asks when Upload is tapped */ });
    return () => { alive = false; };
  }, [surface]);
  const done = useCallback<Granted>((id, expiresAt) => {
    const next = { id, until: expiresAt ? Date.parse(expiresAt) : NO_EXPIRY };
    grantRef.current = next;
    setGrant(next);
    setOpen(false);
    const action = pending.current; pending.current = null;
    // Opening a file picker may need a fresh tap; the browser then simply ignores it and the person taps again.
    try { action?.(); } catch { /* ignore */ }
  }, []);
  const close = useCallback(() => { pending.current = null; setOpen(false); }, []);
  return {
    consentId: grant?.id ?? null,
    ready: !!grant,
    getHeaders: (): Record<string, string> => { const g = current(); return g ? { [CONSENT_HEADER]: g.id } : {}; },
    run: (action) => { if (current()) action(); else { pending.current = action; setOpen(true); } },
    gate: <UploadConsentGate surface={surface} open={open} onClose={close} onConsented={done} />,
  };
}
