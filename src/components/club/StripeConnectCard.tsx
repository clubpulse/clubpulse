'use client';

import { useState, useEffect } from 'react';
import '@/components/phase09c/p9c.css';
import type { ClubStripeAccount } from '@/lib/types/subscription';

type Props = {
  clubId: string;
  stripeAccount: ClubStripeAccount | null;
};

export function StripeConnectCard({ clubId, stripeAccount }: Props) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(stripeAccount);

  const isComplete = status?.onboarding_complete;
  const chargesEnabled = status?.charges_enabled;

  async function handleConnect() {
    setLoading(true);
    try {
      const res = await fetch('/api/club/stripe/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ club_id: clubId }),
      });
      const data = await res.json();
      if (data.onboarding_url) {
        window.location.href = data.onboarding_url;
      }
    } catch (err) {
      console.error('Connect error:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleDashboard() {
    setLoading(true);
    try {
      const res = await fetch(`/api/club/stripe/connect?club_id=${clubId}`);
      const data = await res.json();
      if (data.dashboard_url) {
        window.open(data.dashboard_url, '_blank');
      }
    } catch (err) {
      console.error('Dashboard error:', err);
    } finally {
      setLoading(false);
    }
  }

  // Refresh status on mount (in case redirected back from Stripe)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('stripe') === 'complete') {
      fetch(`/api/club/stripe/connect?club_id=${clubId}`)
        .then((r) => r.json())
        .then((data) => {
          if (data.connected) {
            setStatus(data);
          }
        });
    }
  }, [clubId]);

  return (
    <section className="p9c-plate p9c-plan" aria-label="Stripe Connect">
      <div>
        <p className="kicker">Stripe Connect</p>
        <p className="p9c-muted">Connect your club&apos;s Stripe account to accept payments and receive payouts.</p>
      </div>

      <ul className="p9c-checks">
        <StatusRow label="Account linked" done={!!status?.stripe_account_id} />
        <StatusRow label="Onboarding complete" done={!!isComplete} />
        <StatusRow label="Charges enabled" done={!!chargesEnabled} />
        <StatusRow label="Payouts enabled" done={!!status?.payouts_enabled} />
      </ul>

      <div>
        {!isComplete ? (
          <button type="button" className="p9c-btn primary" onClick={handleConnect} disabled={loading}>
            {loading ? 'Setting up...' : status?.stripe_account_id ? 'Complete Stripe onboarding' : 'Connect Stripe account'}
          </button>
        ) : (
          <button type="button" className="p9c-btn" onClick={handleDashboard} disabled={loading}>
            {loading ? 'Loading...' : 'Open Stripe dashboard'}
          </button>
        )}
      </div>
    </section>
  );
}

function StatusRow({ label, done }: { label: string; done: boolean }) {
  return (
    <li data-done={done}>
      <span className="mark">{done ? 'Done' : 'To do'}</span>
      {label}
    </li>
  );
}
