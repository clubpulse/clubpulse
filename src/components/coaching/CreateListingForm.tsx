'use client';

import { useState } from 'react';
import { useDialog } from '@/components/ui/useDialog';
import { COACHING_TYPE_CONFIG, type CoachingType, type SessionFormat } from '@/lib/types/coaching';
import { createListing } from '@/lib/actions/coaching';
import '@/components/phase10c/p10c.css';
interface Props {
  clubId: string;
  onCreated?: () => void;
}

const DURATIONS = [30, 45, 60, 90, 120] as const;
const FORMATS: { value: SessionFormat; label: string }[] = [
  { value: 'individual', label: 'Individual' },
  { value: 'group', label: 'Group' },
  { value: 'online', label: 'Online' },
];

export function CreateListingForm({ clubId, onCreated }: Props) {
  const [open, setOpen] = useState(false);
  const dialogRef = useDialog(open, () => setOpen(false));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    coaching_type: 'batting' as CoachingType,
    session_format: 'individual' as SessionFormat,
    duration_minutes: 60,
    max_players: 1,
    scores_cost: 0,
    qualification: '',
    location: '',
  });

  function set<K extends keyof typeof form>(key: K, value: typeof form[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await createListing({ club_id: clubId, ...form });
    setLoading(false);
    if (res.success) {
      setSuccess(true);
      setTimeout(() => { setOpen(false); setSuccess(false); setForm({ title: '', description: '', coaching_type: 'batting', session_format: 'individual', duration_minutes: 60, max_players: 1, scores_cost: 0, qualification: '', location: '' }); onCreated?.(); }, 1200);
    } else {
      setError(res.error);
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="p10c p10c-btn primary sm">
        + List a Session
      </button>

      {open && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="list-session-title"
          tabIndex={-1}
          onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
          className="p10c"
          style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '24px 16px', overflowY: 'auto' }}
        >
          <form onSubmit={handleSubmit} className="p10c-plate p10c-pad" style={{ width: '100%', maxWidth: 480, display: 'flex', flexDirection: 'column', gap: 16, background: '#1a1a1a' }}>
            <h3 id="list-session-title" className="p10c-h2" style={{ margin: 0, fontSize: 18 }}>List a Coaching Session</h3>

            <label className="p10c-fieldgroup">
              <span className="p10c-label">Session title *</span>
              <input className="p10c-field" required value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Advanced Batting Masterclass" />
            </label>

            <label className="p10c-fieldgroup">
              <span className="p10c-label">Description</span>
              <textarea className="p10c-field" value={form.description} onChange={(e) => set('description', e.target.value)} rows={3} placeholder="What will players learn or work on?" />
            </label>

            <div className="p10c-fieldgroup">
              <span className="p10c-label">Coaching type *</span>
              <div className="p10c-amounts" role="group" aria-label="Coaching type">
                {(Object.keys(COACHING_TYPE_CONFIG) as CoachingType[]).map((t) => (
                  <button key={t} type="button" onClick={() => set('coaching_type', t)} aria-pressed={form.coaching_type === t}>
                    {COACHING_TYPE_CONFIG[t].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p10c-form">
              <label className="p10c-fieldgroup">
                <span className="p10c-label">Format *</span>
                <select className="p10c-field" value={form.session_format} onChange={(e) => set('session_format', e.target.value as SessionFormat)}>
                  {FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>
              </label>
              <label className="p10c-fieldgroup">
                <span className="p10c-label">Duration *</span>
                <select className="p10c-field" value={form.duration_minutes} onChange={(e) => set('duration_minutes', Number(e.target.value))}>
                  {DURATIONS.map((d) => <option key={d} value={d}>{d} min</option>)}
                </select>
              </label>
            </div>

            {form.session_format === 'group' && (
              <label className="p10c-fieldgroup">
                <span className="p10c-label">Max players *</span>
                <input className="p10c-field" type="number" min={2} max={20} value={form.max_players} onChange={(e) => set('max_players', Number(e.target.value))} />
              </label>
            )}

            <label className="p10c-fieldgroup">
              <span className="p10c-label">Scores price (0 = free)</span>
              <input className="p10c-field" type="number" min={0} step={10} value={form.scores_cost} onChange={(e) => set('scores_cost', Number(e.target.value))} />
            </label>

            <div className="p10c-form">
              <label className="p10c-fieldgroup">
                <span className="p10c-label">Qualification</span>
                <input className="p10c-field" value={form.qualification} onChange={(e) => set('qualification', e.target.value)} placeholder="ECB Level 2" />
              </label>
              <label className="p10c-fieldgroup">
                <span className="p10c-label">Location</span>
                <input className="p10c-field" value={form.location} onChange={(e) => set('location', e.target.value)} placeholder="Club nets / Zoom" />
              </label>
            </div>

            {error && <p className="p10c-status" data-kind="err" role="alert">{error}</p>}
            {success && <p className="p10c-status" data-kind="ok" role="status">Listing created.</p>}

            <div className="p10c-actions">
              <button type="button" onClick={() => setOpen(false)} className="p10c-btn" style={{ flex: 1 }}>Cancel</button>
              <button type="submit" disabled={loading || success} className="p10c-btn primary" style={{ flex: 2 }}>
                {loading ? 'Creating…' : 'Create Listing'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
