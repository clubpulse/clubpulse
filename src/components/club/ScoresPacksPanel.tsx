'use client';

import { useState } from 'react';
import '@/components/phase10c/p10c.css';
import { SCORES_PER_GBP } from '@/lib/types/scores';
import type { ScoresPack, ScoresPackPurchase } from '@/lib/types/subscription';

type Props = {
  clubId: string;
  packs: ScoresPack[];
  poolBalance: number;
  recentPurchases: ScoresPackPurchase[];
};

export function ScoresPacksPanel({ clubId, packs, poolBalance, recentPurchases }: Props) {
  const [loading, setLoading] = useState<string | null>(null);

  async function handlePurchase(packId: string) {
    setLoading(packId);
    try {
      const res = await fetch('/api/club/scores-packs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ club_id: clubId, pack_id: packId }),
      });
      const data = await res.json();
      if (data.checkout_url) {
        window.location.assign(data.checkout_url);
      }
    } catch (err) {
      console.error('Purchase error:', err);
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="p10c">
      {/* Pool balance */}
      <div className="p10c-pool">
        <div>
          <small>Scores pool</small>
          <b>{poolBalance.toLocaleString()}</b>
        </div>
        <div className="face">
          <small>Face value</small>
          <b>£{(poolBalance / SCORES_PER_GBP).toFixed(2)}</b>
        </div>
      </div>

      {/* Packs grid */}
      <section>
        <h2 className="p10c-h2">Fund Scores packs for your members</h2>
        <div className="p10c-grid">
          {packs.map((pack) => (
            <div key={pack.id} className="p10c-card" style={{ ['--k' as string]: '#C6FF1A' }}>
              <span className="name">{pack.name}</span>
              <span className="big">{pack.scores_amount.toLocaleString()}</span>
              <span className="sub">{pack.description}</span>
              <button type="button" className="p10c-btn primary block" onClick={() => handlePurchase(pack.id)} disabled={loading !== null}>
                {loading === pack.id
                  ? 'Opening checkout...'
                  : `Buy · £${(pack.price_pence / 100).toFixed(2)}`}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Purchase history */}
      {recentPurchases.length > 0 && (
        <section className="p10c-plate p10c-pad">
          <h2 className="p10c-h2">Recent purchases</h2>
          <ul className="p10c-ledger">
            {recentPurchases.map((p) => (
              <li key={p.id}>
                <span className="amt">+{p.scores_amount.toLocaleString()}</span>
                <span>£{(p.price_pence / 100).toFixed(2)}</span>
                <span className="p10c-tag" data-kind={p.payment_status === 'succeeded' ? 'ok' : p.payment_status === 'pending' ? 'warn' : 'err'}>{p.payment_status}</span>
                <span className="when">
                  {new Date(p.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
