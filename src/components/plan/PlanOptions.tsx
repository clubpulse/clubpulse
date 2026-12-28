'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import '@/components/phase10c/p10c.css';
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
    <div className="p10c">
      <div className="p10c-plans">
        {offer.options.map((o) => (
          <div key={o.plan} className="p10c-plan">
            <h3 className="p10c-h2" style={{ margin: 0 }}>{o.label}</h3>
            <p className="per">a month</p>
            <OrderBreakdown basePence={o.pence} verifiedClubMember={verifiedClubMember} promo={null} />
            <button type="button" className="p10c-btn primary block" onClick={() => choose(o.plan)} disabled={busy !== null} style={{ marginTop: 8 }}>
              {busy === o.plan ? 'Opening' : 'Pay with Square'}
            </button>
          </div>
        ))}
      </div>
      <label className="p10c-fieldgroup" style={{ maxWidth: 300 }}>
        <span className="p10c-label">Promo code (optional)</span>
        <input className="p10c-field" value={promo} onChange={(e) => setPromo(e.target.value)} autoComplete="off" />
      </label>
      <p className="p10c-muted">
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
    <button type="button" className="p10c-btn danger" onClick={cancel} disabled={busy}>
      {busy ? 'Working' : 'Cancel my plan'}
    </button>
  );
}
