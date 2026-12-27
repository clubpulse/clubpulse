'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { card, cardTitle, muted, pill } from '@/components/play/ui';
import { type Offer, type PlayerPlan } from '@/lib/billing/player-plans';
import { OrderBreakdown } from '@/components/payments/OrderBreakdown';

async function go(path: string, body?: unknown) {
  const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.url) throw new Error(json.error ?? 'Something went wrong. Please try again.');
  window.location.assign(json.url as string);
}

export function PlanOptions({ offer, verifiedClubMember = false }: { offer: Offer; verifiedClubMember?: boolean }) {
  const [busy, setBusy] = useState<PlayerPlan | null>(null);
  const [promo, setPromo] = useState('');

  const choose = async (plan: PlayerPlan) => {
    setBusy(plan);
    try { await go('/api/player/plan', { plan, promoCode: promo.trim() || undefined }); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Something went wrong.'); setBusy(null); }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
      {offer.options.map((o) => (
        <div key={o.plan} style={card}>
          <p style={cardTitle}>{o.label}</p>
          <p style={{ margin: '4px 0 8px', fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: '16px', color: 'rgba(255,255,255,0.6)' }}>a month</p>
          <OrderBreakdown basePence={o.pence} verifiedClubMember={verifiedClubMember} promo={null} />
          <button type="button" onClick={() => choose(o.plan)} disabled={busy !== null} style={{ ...pill('gold', busy !== null), marginTop: '16px' }}>
            {busy === o.plan ? 'Opening' : 'Pay with Square'}
          </button>
        </div>
      ))}
      <label style={{ ...muted, gridColumn: '1 / -1', display: 'grid', gap: 6 }}>
        Promo code (optional)
        <input value={promo} onChange={(e) => setPromo(e.target.value)} autoComplete="off" style={{ minHeight: 44, borderRadius: 10, padding: '0 12px', background: 'rgba(255,255,255,0.08)', color: '#fff', border: '1px solid rgba(255,255,255,0.2)', maxWidth: 260 }} />
      </label>
      <p style={{ ...muted, gridColumn: '1 / -1' }}>
        Paid monthly and renews each month until you cancel. The order is price, minus 20% if you are a verified club member, minus your promo code, minus Scores (500 = £1). You can cancel at any time from this page.
        Payment is taken securely by Square on the web; SHIFTUP never sees your card number.
      </p>
    </div>
  );
}

export function ManagePlanButton() {
  const [busy, setBusy] = useState(false);
  const cancel = async () => {
    if (!window.confirm('Cancel your plan? You keep it until the end of the month you have paid for.')) return;
    setBusy(true);
    try {
      const res = await fetch('/api/player/plan/cancel', { method: 'POST' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? 'Something went wrong. Please try again.');
      window.location.reload();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Something went wrong.'); setBusy(false); }
  };
  return (
    <button type="button" onClick={cancel} disabled={busy} style={pill('blue', busy)}>
      {busy ? 'Working' : 'Cancel my plan'}
    </button>
  );
}
