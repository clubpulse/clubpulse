'use client';

// The verification status of a player's plan, and the "Get coach to verify" action.

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CircleAlert, ShieldCheck } from 'lucide-react';
import { canSubmit, statusPill, type VerificationStatus } from '@/lib/academy/plan-status';
import { card, note, postJson, primary, TONES } from '@/components/academy/plan-ui';

type Coach = { id: string; name: string };
type Props = {
  planId: string | null;
  status: VerificationStatus;
  coachName: string | null;
  verifiedAt: string | null;
  coachNotes: string | null;
  madeByCoach: boolean;
  fromAi: boolean;
  coaches: Coach[];
};

const dateText = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : null);

export function PlanBadges({ status, coachName, fromAi, madeByCoach }: { status: VerificationStatus; coachName: string | null; fromAi: boolean; madeByCoach: boolean }) {
  const pill = statusPill(status, coachName);
  const tone = TONES[pill.tone];
  const base = { padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700 } as const;
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
      <span data-plan-status={status} style={{ ...base, background: tone.bg, color: tone.fg, border: `1px solid ${tone.border}`, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        {status === 'verified' && <ShieldCheck aria-hidden size={14} />}
        {pill.label}
      </span>
      <span style={{ ...base, background: 'rgba(255,255,255,0.08)', color: '#fff' }}>{madeByCoach ? 'Made by your coach' : fromAi ? 'AI plan' : 'Library plan'}</span>
    </div>
  );
}

export function PlanVerification({ planId, status, coachName, verifiedAt, coachNotes, madeByCoach, fromAi, coaches }: Props) {
  const router = useRouter();
  const [pick, setPick] = useState(coaches[0]?.id ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pill = statusPill(status, coachName);

  async function send(coachId: string) {
    if (!planId) return;
    setBusy(true); setError(null);
    try { await postJson('/api/academy/plan', { action: 'submit', planId, coachId }); router.refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not send the plan.'); }
    finally { setBusy(false); }
  }

  const askable = !madeByCoach && !!planId && canSubmit(status);
  return (
    <div data-plan-verification style={{ ...card, display: 'grid', gap: 10 }}>
      <PlanBadges status={status} coachName={coachName} fromAi={fromAi} madeByCoach={madeByCoach} />
      {pill.detail && <p style={note}>{pill.detail}{status === 'verified' && dateText(verifiedAt) ? ` on ${dateText(verifiedAt)}` : ''}.</p>}
      {coachNotes && status !== 'draft' && (
        <p style={{ ...note, color: '#fff', borderLeft: '3px solid #2DD4BF', paddingLeft: 12 }}>{coachNotes}</p>
      )}
      {status === 'changes_requested' && <p style={note}>Adjust your plan, or make a new one, then send it again.</p>}
      {status === 'pending_review' && <p style={note}>Your coach will look at it soon. You can keep using it in the meantime.</p>}

      {askable && coaches.length === 0 && (
        <p style={note}>Once a coach is linked to you through a squad or a booked session, you can send your plan to them to check.</p>
      )}
      {askable && coaches.length === 1 && (
        <button type="button" style={{ ...primary, opacity: busy ? 0.55 : 1 }} disabled={busy} onClick={() => send(coaches[0].id)}>
          {busy ? 'Sending' : `Get ${coaches[0].name} to verify`}
        </button>
      )}
      {askable && coaches.length > 1 && (
        <div style={{ display: 'grid', gap: 10 }}>
          <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.8)' }}>
            Choose a coach
            <select value={pick} onChange={(e) => setPick(e.target.value)} style={{ minHeight: 48, borderRadius: 12, border: '1px solid rgba(255,255,255,0.35)', background: '#0A1024', color: '#fff', fontSize: 16, padding: '0 14px' }}>
              {coaches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <button type="button" style={{ ...primary, opacity: busy || !pick ? 0.55 : 1 }} disabled={busy || !pick} onClick={() => send(pick)}>{busy ? 'Sending' : 'Get coach to verify'}</button>
        </div>
      )}
      {error && <p role="alert" style={{ ...note, color: '#F8509A', display: 'flex', gap: 8, alignItems: 'center' }}><CircleAlert aria-hidden size={16} />{error}</p>}
    </div>
  );
}
