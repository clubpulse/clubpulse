'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { rateSession } from '@/lib/actions/coaching';

export function RateSessionForm({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    if (!rating) { setError('Pick a rating from 1 to 5.'); return; }
    setBusy(true); setError('');
    const res = await rateSession(bookingId, rating, feedback.trim() || undefined);
    setBusy(false);
    if (!res.success) { setError(res.error); return; }
    router.push('/coaching?tab=my-bookings');
    router.refresh();
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div role="radiogroup" aria-label="Rating out of 5" style={{ display: 'flex', gap: 8 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} onClick={() => setRating(n)}
            style={{ width: 52, height: 52, borderRadius: 14, border: `1px solid ${rating === n ? '#C6FF1A' : 'rgba(255,255,255,0.2)'}`, background: rating === n ? '#C6FF1A' : '#121A36', color: rating === n ? '#0A1024' : '#fff', fontWeight: 800, fontSize: 18, cursor: 'pointer' }}>
            {n}
          </button>
        ))}
      </div>
      <textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} rows={3} maxLength={500} placeholder="Anything you want to tell your coach? (optional)"
        style={{ width: '100%', boxSizing: 'border-box', padding: 12, borderRadius: 12, background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', fontSize: 14, fontFamily: "'Inter', sans-serif" }} />
      {error && <p role="alert" style={{ margin: 0, fontSize: 13, color: '#F8509A' }}>{error}</p>}
      <button type="button" onClick={submit} disabled={busy}
        style={{ alignSelf: 'flex-start', minHeight: 50, padding: '0 24px', borderRadius: 999, border: 'none', background: '#C6FF1A', color: '#0A1024', fontWeight: 700, fontSize: 15, cursor: busy ? 'not-allowed' : 'pointer' }}>
        {busy ? 'Sending' : 'Send rating'}
      </button>
    </div>
  );
}
