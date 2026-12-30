'use client';

import { useState } from 'react';
import { useDialog } from '@/components/ui/useDialog';
import { COACHING_TYPE_CONFIG, SESSION_FORMAT_LABEL, type CoachingListing } from '@/lib/types/coaching';
import { bookSession } from '@/lib/actions/coaching';
import { formatScores } from '@/lib/utils/format';
import '@/components/phase09b/p9b.css';
import { CoachingTypeIcon } from '@/components/coaching/CoachingTypeIcon';
interface Props {
  listing: CoachingListing;
  userBalance: number;
}

export function CoachingCard({ listing, userBalance }: Props) {
  const [showModal, setShowModal] = useState(false);
  const dialogRef = useDialog(showModal, () => setShowModal(false));
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const typeConfig = COACHING_TYPE_CONFIG[listing.coaching_type];
  const canAfford = userBalance >= listing.scores_cost;

  async function handleBook() {
    if (!date) return;
    setLoading(true);
    const res = await bookSession(listing.id, date, time || undefined);
    setLoading(false);
    if (res.success) {
      setResult({ ok: true, msg: listing.scores_cost > 0 ? `Booked! ${formatScores(res.data.scores_paid)} Scores deducted.` : 'Booked for free!' });
    } else {
      setResult({ ok: false, msg: res.error === 'insufficient_scores' ? 'Not enough Scores.' : res.error });
    }
  }

  return (
    <>
      <article className="p9b-listing">
        <div className="top">
          <div className="icon" aria-hidden="true">
            <CoachingTypeIcon type={listing.coaching_type} size={20} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h3>{listing.title}</h3>
            {listing.coach_profile && (
              <p className="by">
                {listing.coach_profile.full_name}
                {listing.qualification && (
                  <span className="p9b-tag qual" style={{ marginLeft: 6 }}>{listing.qualification}</span>
                )}
              </p>
            )}
          </div>
        </div>

        {listing.description && <p className="desc">{listing.description}</p>}

        <div className="p9b-tags">
          {[
            typeConfig.label,
            SESSION_FORMAT_LABEL[listing.session_format],
            `${listing.duration_minutes} min`,
            listing.location ?? null,
          ].filter(Boolean).map((tag) => (
            <span key={tag} className="p9b-tag">{tag}</span>
          ))}
          {listing.session_format === 'group' && listing.max_players > 1 && (
            <span className="p9b-tag">Up to {listing.max_players} players</span>
          )}
        </div>

        <div className="foot">
          <div>
            {listing.avg_rating != null && (
              <span className="rate">
                {listing.avg_rating.toFixed(1)} <span>({listing.total_sessions_delivered})</span>
              </span>
            )}
            {listing.avg_rating == null && listing.total_sessions_delivered > 0 && (
              <span className="rate"><span>{listing.total_sessions_delivered} sessions</span></span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="price">{listing.scores_cost === 0 ? 'Free' : `${formatScores(listing.scores_cost)} Scores`}</span>
            <button
              type="button"
              className="p9b-book"
              onClick={() => setShowModal(true)}
              disabled={!canAfford && listing.scores_cost > 0}
            >
              {canAfford || listing.scores_cost === 0 ? 'Book' : 'Insufficient Scores'}
            </button>
          </div>
        </div>
      </article>

      {/* Book modal */}
      {showModal && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-session-title"
          tabIndex={-1}
          onClick={(e) => { if (e.target === e.currentTarget) setShowModal(false); }}
          style={{
            position: 'fixed', inset: 0, zIndex: 50,
            background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div style={{
            background: '#1a1a1a', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '16px', padding: '24px', width: '100%', maxWidth: '380px',
            fontFamily: "'Inter', sans-serif",
          }}>
            <h3 id="book-session-title" style={{ margin: '0 0 4px', fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 700, fontSize: '18px', color: '#fff' }}>
              Book Session
            </h3>
            <p style={{ margin: '0 0 20px', fontSize: '13px', color: 'rgba(255,255,255,0.72)' }}>
              {listing.title}
            </p>

            {result ? (
              <div style={{
                padding: '14px', borderRadius: '10px',
                background: result.ok ? 'rgba(198,255,26,0.1)' : 'rgba(248,113,113,0.1)',
                border: `1px solid ${result.ok ? 'rgba(198,255,26,0.3)' : 'rgba(248,113,113,0.3)'}`,
                color: result.ok ? '#C6FF1A' : '#f87171',
                fontSize: '14px', marginBottom: '16px', textAlign: 'center',
              }}>
                {result.msg}
              </div>
            ) : (
              <>
                <label style={{ display: 'block', marginBottom: '12px' }}>
                  <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.72)', display: 'block', marginBottom: '6px' }}>
                    Session date *
                  </span>
                  <input
                    type="date"
                    value={date}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setDate(e.target.value)}
                    style={{
                      width: '100%', padding: '8px 12px', borderRadius: '8px',
                      background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)',
                      color: '#fff', fontSize: '14px', boxSizing: 'border-box',
                    }}
                  />
                </label>
                <label style={{ display: 'block', marginBottom: '20px' }}>
                  <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.72)', display: 'block', marginBottom: '6px' }}>
                    Preferred time (optional)
                  </span>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    style={{
                      width: '100%', padding: '8px 12px', borderRadius: '8px',
                      background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)',
                      color: '#fff', fontSize: '14px', boxSizing: 'border-box',
                    }}
                  />
                </label>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    onClick={() => setShowModal(false)}
                    style={{
                      flex: 1, padding: '10px', borderRadius: '10px',
                      background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)',
                      color: 'rgba(255,255,255,0.6)', fontSize: '14px', cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleBook}
                    disabled={!date || loading}
                    style={{
                      flex: 1, padding: '10px', borderRadius: '10px',
                      background: date && !loading ? '#C6FF1A' : 'rgba(198,255,26,0.35)',
                      border: 'none', color: '#0A1024', fontSize: '14px', fontWeight: 600,
                      cursor: date && !loading ? 'pointer' : 'not-allowed',
                    }}
                  >
                    {loading ? 'Booking…' : listing.scores_cost === 0 ? 'Confirm Free' : `Pay ${formatScores(listing.scores_cost)} Scores`}
                  </button>
                </div>
              </>
            )}
            {result && (
              <button
                onClick={() => { setShowModal(false); setResult(null); setDate(''); setTime(''); }}
                style={{
                  width: '100%', padding: '10px', borderRadius: '10px',
                  background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)',
                  color: 'rgba(255,255,255,0.6)', fontSize: '14px', cursor: 'pointer',
                }}
              >
                Close
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
