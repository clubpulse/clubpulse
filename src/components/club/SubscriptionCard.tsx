'use client';

import { useState } from 'react';
import {
  TIER_CONFIG,
  type SubscriptionTier,
  type ClubSubscription,
  formatPence,
  isSubscriptionActive,
} from '@/lib/types/subscription';
import '@/components/phase09c/p9c.css';

type Props = {
  clubId: string;
  subscription: ClubSubscription | null;
};

export function SubscriptionCard({ clubId, subscription }: Props) {
  const [loading, setLoading] = useState<string | null>(null);

  const currentTier = subscription?.tier ?? 'free';
  const isActive = subscription ? isSubscriptionActive(subscription) : true; // free is always active
  const config = TIER_CONFIG[currentTier];

  async function handleUpgrade(tier: SubscriptionTier, billingCycle: 'monthly' | 'annual') {
    setLoading(`${tier}-${billingCycle}`);
    try {
      const res = await fetch('/api/club/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ club_id: clubId, tier, billing_cycle: billingCycle }),
      });
      const data = await res.json();
      if (data.checkout_url) {
        window.location.assign(data.checkout_url);
      }
    } catch (err) {
      console.error('Upgrade error:', err);
    } finally {
      setLoading(null);
    }
  }

  async function handleManageBilling() {
    setLoading('portal');
    try {
      const res = await fetch('/api/club/subscription/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ club_id: clubId }),
      });
      const data = await res.json();
      if (data.portal_url) {
        window.location.href = data.portal_url;
      }
    } catch (err) {
      console.error('Portal error:', err);
    } finally {
      setLoading(null);
    }
  }

  const fmt = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const upgrades = (Object.entries(TIER_CONFIG) as [SubscriptionTier, (typeof TIER_CONFIG)[SubscriptionTier]][])
    .filter(([t]) => {
      const tiers: SubscriptionTier[] = ['free', 'starter', 'pro', 'elite'];
      return tiers.indexOf(t) > tiers.indexOf(currentTier);
    });

  return (
    <section className="p9c-plate p9c-plan" aria-label="Your plan">
      <div>
        <p className="kicker">Your plan</p>
        <div className="inline">
          <p className="now">{config.label}</p>
          <span className="p9c-tag" data-k={isActive ? 'ok' : 'bad'}>{subscription?.status ?? 'active'}</span>
        </div>
        {subscription?.current_period_end && (
          <p className="p9c-muted" style={{ marginTop: 6 }}>
            {subscription.cancel_at_period_end ? 'Cancels' : 'Renews'} {fmt(subscription.current_period_end)}
          </p>
        )}
        {subscription?.trial_end && subscription.status === 'trialing' && (
          <p className="p9c-muted" style={{ marginTop: 4 }}>Trial ends {fmt(subscription.trial_end)}</p>
        )}
      </div>

      <ul className="p9c-checks">
        {config.features.map((f) => (
          <li key={f} data-done="true"><span className="mark">Included</span>{f}</li>
        ))}
      </ul>

      {currentTier !== 'elite' && (
        <div style={{ display: 'grid', gap: 10 }}>
          <h3 className="p9c-h2" style={{ margin: 0 }}>Upgrade</h3>
          <div className="p9c-tiers">
            {upgrades.map(([tier, cfg]) => (
              <div key={tier} className="p9c-tier">
                <b>{cfg.label}</b>
                <span>{formatPence(cfg.monthlyPence)}/mo · {formatPence(cfg.annualPence)}/yr</span>
                <div className="acts">
                  <button type="button" className="p9c-btn sm" onClick={() => handleUpgrade(tier, 'monthly')} disabled={loading !== null}>
                    {loading === `${tier}-monthly` ? '...' : 'Monthly'}
                  </button>
                  <button type="button" className="p9c-btn sm primary" onClick={() => handleUpgrade(tier, 'annual')} disabled={loading !== null}>
                    {loading === `${tier}-annual` ? '...' : 'Annual (save 2mo)'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subscription?.stripe_customer_id && (
        <div>
          <button type="button" className="p9c-btn" onClick={handleManageBilling} disabled={loading === 'portal'}>
            {loading === 'portal' ? 'Opening...' : 'Manage billing & invoices'}
          </button>
        </div>
      )}
    </section>
  );
}
