'use client';

import { useState } from 'react';
import '@/components/phase10c/p10c.css';
import type { CoachWithProfile } from '@/lib/admin/coach-service';
import { CERT_LABELS } from '@/lib/types/coach';

interface Props {
  clubId: string;
  coaches: CoachWithProfile[];
}

export function CoachList({ clubId, coaches: initial }: Props) {
  const [coaches, setCoaches] = useState(initial);
  const [loading, setLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<{ id: string; text: string; ok: boolean } | null>(null);

  const pending = coaches.filter((c) => !c.is_approved);
  const approved = coaches.filter((c) => c.is_approved);

  async function handleAction(coachId: string, action: 'approve' | 'reject') {
    setLoading(coachId);
    setMessage(null);
    try {
      const res = await fetch('/api/club/coaches', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ club_id: clubId, coach_profile_id: coachId, action }),
      });
      const json = await res.json();
      if (json.success) {
        setCoaches((prev) =>
          prev.map((c) =>
            c.id === coachId ? { ...c, is_approved: action === 'approve' } : c,
          ),
        );
        setMessage({ id: coachId, text: action === 'approve' ? 'Approved' : 'Rejected', ok: true });
      } else {
        setMessage({ id: coachId, text: json.error ?? 'Failed', ok: false });
      }
    } catch {
      setMessage({ id: coachId, text: 'Network error', ok: false });
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="p10c">
      {/* Pending approval */}
      {pending.length > 0 && (
        <section className="p10c-plate p10c-pad">
          <h2 className="p10c-h2">Pending approval ({pending.length})</h2>
          <ul className="p10c-list">
            {pending.map((coach) => (
              <li key={coach.id} className="p10c-row" style={{ ['--k' as string]: '#fbbf24' }}>
                <div>
                  <b>{coach.full_name ?? coach.display_name ?? 'Coach'}</b>
                  <small>
                    {coach.specialisations.length > 0
                      ? coach.specialisations.join(', ')
                      : 'No specialisations listed'}
                    {coach.experience_years > 0 && ` · ${coach.experience_years}yr experience`}
                  </small>
                  {message?.id === coach.id && (
                    <p className="p10c-status" data-kind={message.ok ? 'ok' : 'err'} role={message.ok ? 'status' : 'alert'} style={{ marginTop: 6 }}>{message.text}</p>
                  )}
                </div>
                <div className="p10c-actions">
                  <button type="button" className="p10c-btn sm ok" onClick={() => handleAction(coach.id, 'approve')} disabled={loading === coach.id}>Approve</button>
                  <button type="button" className="p10c-btn sm danger" onClick={() => handleAction(coach.id, 'reject')} disabled={loading === coach.id}>Reject</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Approved coaches */}
      <section className="p10c-plate p10c-pad">
        <h2 className="p10c-h2">Active coaches ({approved.length})</h2>
        {approved.length === 0 ? (
          <p className="p10c-muted">No approved coaches yet.</p>
        ) : (
          <ul className="p10c-list">
            {approved.map((coach) => (
              <li key={coach.id} className="p10c-row" style={{ ['--k' as string]: '#C6FF1A' }}>
                <div>
                  <b>{coach.full_name ?? coach.display_name ?? 'Coach'}</b>
                  <small>
                    {coach.specialisations.join(', ') || 'General'}
                    {' · '}
                    {coach.total_sessions} session{coach.total_sessions !== 1 ? 's' : ''}
                    {coach.avg_rating != null && ` ·  ${coach.avg_rating}`}
                    {!coach.is_visible && ' · Hidden'}
                  </small>
                </div>
                <div className="p10c-actions">
                  {coach.certifications_count > 0 && (
                    <span className="p10c-tag">
                      {coach.certifications_count} cert{coach.certifications_count !== 1 ? 's' : ''}
                    </span>
                  )}
                  <button type="button" className="p10c-btn sm danger" onClick={() => handleAction(coach.id, 'reject')} disabled={loading === coach.id}>
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
