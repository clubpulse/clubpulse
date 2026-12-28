'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { rateSession } from '@/lib/actions/coaching';
import '@/components/phase10c/p10c.css';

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
    <div className="p10c">
      <div className="p10c-amounts" role="radiogroup" aria-label="Rating out of 5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} onClick={() => setRating(n)}>
            {n}
          </button>
        ))}
      </div>
      <textarea className="p10c-field" aria-label="Feedback for your coach" value={feedback} onChange={(e) => setFeedback(e.target.value)} rows={3} maxLength={500} placeholder="Anything you want to tell your coach? (optional)" />
      {error && <p role="alert" className="p10c-status" data-kind="err">{error}</p>}
      <div>
        <button type="button" onClick={submit} disabled={busy} className="p10c-btn primary">
          {busy ? 'Sending' : 'Send rating'}
        </button>
      </div>
    </div>
  );
}
