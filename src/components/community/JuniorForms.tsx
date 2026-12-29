'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import '@/components/phase08/p8.css';
import { registerJuniorAction, setJuniorConsentAction } from '@/lib/actions/juniors';

const DETAILS: Record<string, { label: string; detail: string }> = {
  general_participation: { label: 'Taking part', detail: 'Training and club activities' },
  data_processing: { label: 'Data processing', detail: 'The club holding and using their details' },
  medical_treatment: { label: 'Emergency medical treatment', detail: 'If you cannot be reached in an emergency' },
  photo_video: { label: 'Photos and video', detail: 'Being photographed or filmed at club events' },
  social_media: { label: 'Social media', detail: 'Appearing in the club’s posts' },
  travel: { label: 'Travel', detail: 'Travelling with the team' },
  coaching_observation: { label: 'One-to-one coaching', detail: 'Individual sessions with a club coach' },
};

const CONSENT_TYPES = Object.keys(DETAILS);

const field = { width: '100%', padding: 10, borderRadius: 4, border: '1px solid rgba(16,18,17,0.22)', background: '#fff', color: '#101211', marginTop: 4 } as const;
const btn = { background: '#C6FF1A', color: '#0A1024', border: 0, borderRadius: 4, padding: '10px 16px', fontWeight: 800, cursor: 'pointer', whiteSpace: 'nowrap', minWidth: 112, minHeight: 44 } as const;

export function JuniorConsents({ childId, initial }: { childId: string; initial: Record<string, 'granted' | 'withdrawn'> }) {
  const [consents, setConsents] = useState(initial);
  const [note, setNote] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const set = (type: string, granted: boolean) => {
    const before = consents;
    setConsents({ ...before, [type]: granted ? 'granted' : 'withdrawn' });
    setNote(null);
    start(async () => {
      const r = await setJuniorConsentAction(childId, type, granted);
      if (!r.success) {
        setConsents(before);
        setNote(r.error ?? 'Not saved.');
      }
    });
  };

  return (
    <div className="p8-parent p8-consents" style={{ display: 'grid', gap: 10 }}>
      {CONSENT_TYPES.map((type) => {
        const on = consents[type] === 'granted';
        const copy = DETAILS[type];
        return (
          <div key={type} className="p8-consent-row" data-state={on ? 'granted' : 'none'} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', padding: '8px 0', borderTop: '1px solid rgba(16,18,17,0.12)' }}>
            <div>
              <div style={{ fontWeight: 700 }}>{copy?.label ?? type}</div>
              <div style={{ fontSize: 13, color: '#3d4440' }}>{copy?.detail}</div>
            </div>
            <button type="button" disabled={pending} aria-pressed={on} onClick={() => set(type, !on)} style={{ ...btn, background: on ? 'transparent' : '#C6FF1A', color: on ? '#10251E' : '#0A1024', border: on ? '1px solid rgba(16,18,17,0.28)' : 0 }}>
              {on ? 'Granted' : 'Not granted'}
            </button>
          </div>
        );
      })}
      {note && <p role="alert" style={{ margin: 0 }}>{note}</p>}
    </div>
  );
}

export function AddJuniorForm() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [note, setNote] = useState<string | null>(null);
  const [consents, setConsents] = useState<string[]>([]);

  const toggle = (type: string) => setConsents((cur) => (cur.includes(type) ? cur.filter((t) => t !== type) : [...cur, type]));

  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      setNote(null);
      start(async () => {
        const r = await registerJuniorAction({
          first_name: data.get('first_name'),
          last_name: data.get('last_name'),
          date_of_birth: data.get('date_of_birth'),
          gender: data.get('gender') || null,
          relationship: data.get('relationship') || 'parent',
          emergency_contact_name: data.get('emergency_contact_name') || null,
          emergency_contact_phone: data.get('emergency_contact_phone') || null,
          medical_notes: data.get('medical_notes') || null,
          consents,
        });
        if (!r.success) { setNote(r.error); return; }
        router.push(`/parent/juniors/${r.data.id}`);
      });
    }} style={{ display: 'grid', gap: 12 }}>
      <label>First name<input name="first_name" required maxLength={60} style={field} /></label>
      <label>Last name<input name="last_name" required maxLength={60} style={field} /></label>
      <label>Date of birth<input name="date_of_birth" type="date" required style={field} /></label>
      <label>Relationship
        <select name="relationship" defaultValue="parent" style={field}>
          <option value="parent">Parent</option>
          <option value="guardian">Guardian</option>
          <option value="carer">Carer</option>
        </select>
      </label>
      <label>Gender, if you want to say
        <select name="gender" defaultValue="" style={field}>
          <option value="">Not saying</option>
          <option value="female">Girl</option>
          <option value="male">Boy</option>
          <option value="other">Other</option>
          <option value="prefer_not_to_say">Prefer not to say</option>
        </select>
      </label>
      <label>Emergency contact name<input name="emergency_contact_name" maxLength={100} style={field} /></label>
      <label>Emergency contact phone<input name="emergency_contact_phone" maxLength={20} style={field} /></label>
      <label>Medical notes<textarea name="medical_notes" maxLength={1000} style={{ ...field, minHeight: 80 }} /></label>
      <fieldset style={{ border: '1px solid rgba(16,18,17,0.18)', borderRadius: 4, padding: 12 }}>
        <legend style={{ padding: '0 6px' }}>Consents you give now</legend>
        {CONSENT_TYPES.map((type) => (
          <label key={type} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', margin: '8px 0' }}>
            <input type="checkbox" checked={consents.includes(type)} onChange={() => toggle(type)} />
            <span><strong>{DETAILS[type]?.label ?? type}</strong><br /><span style={{ opacity: 0.7, fontSize: 13 }}>{DETAILS[type]?.detail}</span></span>
          </label>
        ))}
      </fieldset>
      <button type="submit" disabled={pending} style={btn}>{pending ? 'One moment…' : 'Add junior'}</button>
      {note && <p role="alert" style={{ margin: 0 }}>{note}</p>}
    </form>
  );
}
